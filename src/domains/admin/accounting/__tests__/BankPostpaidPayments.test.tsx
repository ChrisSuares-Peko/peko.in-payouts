import '@testing-library/jest-dom/vitest';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Mock, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { downloadBankPostpaidPayments, getBankPostpaidPayments } from '../api/bankPostpaidPayments';
import { getBankTransferLedger, getBankTransferTransactions } from '../api/paymentGatewayLedger';
import { AccountingShellProvider } from '../context/AccountingShellContext';
import BankTransferLedgerDetail from '../pages/BankTransferLedgerDetail';
import { PostpaidJournalEntry } from '../types/postpaidJournals';

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return {
        ...actual,
        useNavigate: () => vi.fn(),
        Navigate: ({ to }: { to: string }) => <div data-testid="navigate">{to}</div>,
    };
});

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));

vi.mock('../api/paymentGatewayLedger', () => ({
    getBankTransferLedger: vi.fn(),
    getBankTransferTransactions: vi.fn(),
    downloadBankTransferTransactions: vi.fn(),
}));

vi.mock('../api/bankPostpaidPayments', () => ({
    getBankPostpaidPayments: vi.fn(),
    downloadBankPostpaidPayments: vi.fn(),
}));

const STATE = { reducer: { auth: { role: 'system_user', id: 7 } } };

const BANK = {
    gatewayAccountId: 'banks',
    gatewayName: 'Banks',
    accountType: null,
    received: 27374.25,
    transferCount: 3,
    lastTransferDate: '2026-12-05',
    awaitingJournalCount: 1,
    accountCount: 2,
};

const SUMMARY = {
    received: 2373.75,
    transferCount: 1,
    lastTransferDate: '2026-12-05',
    receivedToDate: 27374.25,
    awaitingJournalCount: 1,
    awaitingJournalAmount: 500,
    accounts: [
        {
            bankAccountId: '460000000012345',
            bankName: 'HDFC Current Account',
            received: 2373.75,
            transferCount: 1,
        },
        {
            bankAccountId: '460000000099999',
            bankName: 'ICICI Current Account',
            received: 0,
            transferCount: 0,
        },
    ],
    postpaidUnavailable: false,
};

const POSTED = { state: 'posted' as const, note: null, detail: null };

const RECEIVED: PostpaidJournalEntry = {
    paymentId: '31',
    reference: 'PPP-31',
    valueDate: '2026-12-05',
    amount: 2373.75,
    bankReference: 'HDFC0000001234',
    billMonths: ['2026-10', '2026-11'],
    status: 'success',
    subscriber: { credentialId: 105, name: 'Acme Traders', username: '100000105' },
    receipt: {
        recorded: true,
        journalDate: '2026-12-05',
        providerJournalId: '9001',
        ledgerAccountName: 'HDFC Current Account',
        amount: 2373.75,
        reason: null,
        attemptedAt: '2026-12-07T10:00:00.000Z',
    },
    reversal: null,
    receiptPosting: POSTED,
    reversalPosting: null,
    inBooks: true,
};

const NEVER_SENT: PostpaidJournalEntry = {
    ...RECEIVED,
    paymentId: '32',
    reference: 'PPP-32',
    amount: 500,
    bankReference: null,
    billMonths: [],
    status: 'refunded',
    subscriber: { credentialId: 106, name: 'Bolt Logistics', username: '100000106' },
    receipt: null,
    receiptPosting: { state: 'notPosted', note: 'Not recorded yet', detail: null },
    reversalPosting: { state: 'notPosted', note: 'Waiting for the payment entry', detail: null },
    inBooks: false,
};

const POSTPAID_PATH = '/system-user/accounting/payment-gateways/banks/postpaid';

const realGetComputedStyle = window.getComputedStyle.bind(window);

vi.setConfig({ testTimeout: 20000 });

beforeAll(() => {
    window.getComputedStyle = ((el: Element) =>
        realGetComputedStyle(el)) as typeof window.getComputedStyle;
    Object.defineProperty(window, 'innerWidth', { value: 1920, writable: true });
});

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: never) =>
        (selector as unknown as (value: unknown) => unknown)(STATE)
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(vi.fn());
    (getBankTransferLedger as Mock).mockResolvedValue({ bank: BANK, summary: SUMMARY });
    (getBankPostpaidPayments as Mock).mockResolvedValue({
        entries: [RECEIVED, NEVER_SENT],
        recordsTotal: 2,
    });
});

const renderPage = (url = POSTPAID_PATH) =>
    render(
        <AccountingShellProvider value={vi.fn()}>
            <MemoryRouter initialEntries={[url]}>
                <Routes>
                    <Route
                        path="/system-user/accounting/payment-gateways/:id/:tab?"
                        element={<BankTransferLedgerDetail />}
                    />
                </Routes>
            </MemoryRouter>
        </AccountingShellProvider>
    );

describe('the Postpaid Bills tab of the Banks profile', () => {
    it('lists each Postpaid bill paid by bank transfer with the bills it paid and the account it reached', async () => {
        renderPage();

        expect(await screen.findByText('PPP-31', undefined, { timeout: 8000 })).toBeInTheDocument();
        expect(screen.getByText('Postpaid Bill Payments')).toBeInTheDocument();
        expect(screen.getByText('2026-10, 2026-11')).toBeInTheDocument();
        expect(screen.getAllByText('HDFC Current Account').length).toBeGreaterThan(0);
        expect(screen.getByText('Acme Traders').closest('a')).toHaveAttribute(
            'href',
            '/system-user/accounting/subscribers/105/postpaid'
        );
        expect(screen.getByText('awaiting entry')).toBeInTheDocument();
        expect(screen.getByText('Received')).toBeInTheDocument();
        expect(screen.getByText('Reversed')).toBeInTheDocument();
        expect(screen.getByText('Not recorded yet')).toBeInTheDocument();
        expect(screen.getByText('Waiting for the payment entry')).toBeInTheDocument();
        expect(getBankTransferTransactions).not.toHaveBeenCalled();
        expect(getBankPostpaidPayments).toHaveBeenCalledWith(
            expect.objectContaining({
                userId: 7,
                userType: 'system_user',
                page: 1,
                itemsPerPage: 10,
            })
        );
    });

    it('narrows the payments by journal status and by bank account on the server', async () => {
        renderPage();
        await screen.findByText('PPP-31');

        fireEvent.mouseDown(screen.getByText('All bank accounts'));
        fireEvent.click(await screen.findByText('ICICI Current Account'));

        await waitFor(() =>
            expect(getBankPostpaidPayments).toHaveBeenLastCalledWith(
                expect.objectContaining({ bankAccountId: '460000000099999', page: 1 })
            )
        );

        fireEvent.mouseDown(screen.getByText('All entries'));
        fireEvent.click(await screen.findByText('Not recorded'));

        await waitFor(() =>
            expect(getBankPostpaidPayments).toHaveBeenLastCalledWith(
                expect.objectContaining({ status: 'notRecorded', bankAccountId: '460000000099999' })
            )
        );
    });

    it('exports the payments with the filters shown', async () => {
        (downloadBankPostpaidPayments as Mock).mockResolvedValue(new Blob(['x']));
        renderPage(`${POSTPAID_PATH}?from=2026-12-01&to=2026-12-07`);
        await screen.findByText('PPP-31');

        fireEvent.click(screen.getByText('Export Excel'));

        await waitFor(() =>
            expect(downloadBankPostpaidPayments).toHaveBeenCalledWith(
                expect.objectContaining({
                    format: 'excel',
                    userId: 7,
                    from: '2026-12-01',
                    to: '2026-12-07',
                })
            )
        );
    });

    it('says so when no Postpaid bill was paid by bank transfer in the period', async () => {
        (getBankPostpaidPayments as Mock).mockResolvedValue({ entries: [], recordsTotal: 0 });
        renderPage();

        expect(
            await screen.findByText('No Postpaid bills were paid by bank transfer in this period.')
        ).toBeInTheDocument();
    });

    it('warns that the figures cover orders only when Postpaid could not be read', async () => {
        (getBankTransferLedger as Mock).mockResolvedValue({
            bank: BANK,
            summary: { ...SUMMARY, postpaidUnavailable: true },
        });
        renderPage();

        expect(
            await screen.findByText(/Postpaid bill payments could not be loaded/)
        ).toBeInTheDocument();
    });
});
