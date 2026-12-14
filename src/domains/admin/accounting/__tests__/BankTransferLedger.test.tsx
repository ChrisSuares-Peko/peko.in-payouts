import '@testing-library/jest-dom/vitest';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Mock, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    downloadBankTransferTransactions,
    getBankTransferLedger,
    getBankTransferTransactions,
    getPaymentGatewayDetail,
    getPaymentGatewayList,
} from '../api/paymentGatewayLedger';
import { AccountingShellProvider, DrillPanel } from '../context/AccountingShellContext';
import BankTransferLedgerDetail, { bankSummaryItems } from '../pages/BankTransferLedgerDetail';
import PaymentGatewayLedgerDetail from '../pages/PaymentGatewayLedgerDetail';
import PaymentGatewayLedgerList, { showBanksLine } from '../pages/PaymentGatewayLedgerList';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return {
        ...actual,
        useNavigate: () => navigateMock,
        Navigate: ({ to }: { to: string }) => <div data-testid="navigate">{to}</div>,
    };
});

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));

vi.mock('../api/paymentGatewayLedger', () => ({
    getBankTransferLedger: vi.fn(),
    getBankTransferTransactions: vi.fn(),
    downloadBankTransferTransactions: vi.fn(),
    getPaymentGatewayList: vi.fn(),
    getPaymentGatewayDetail: vi.fn(),
    getPaymentGatewayTransactions: vi.fn(),
    getPaymentGatewayPayments: vi.fn(),
    getPaymentGatewaySettlements: vi.fn(),
    getPaymentGatewaySettlementSuggestion: vi.fn(),
    createPaymentGatewayOpeningBalance: vi.fn(),
    createPaymentGatewaySettlement: vi.fn(),
    reversePaymentGatewaySettlement: vi.fn(),
    reversePaymentGatewayFee: vi.fn(),
    createPaymentGatewayFee: vi.fn(),
    createPaymentGatewayPayment: vi.fn(),
    reversePaymentGatewayPayment: vi.fn(),
    updatePaymentGatewayPayment: vi.fn(),
    deletePaymentGatewayPayment: vi.fn(),
    markPaymentGatewayPaymentBooks: vi.fn(),
    updatePaymentGatewaySettlement: vi.fn(),
    deletePaymentGatewaySettlement: vi.fn(),
    updatePaymentGatewayFee: vi.fn(),
    deletePaymentGatewayFee: vi.fn(),
    updatePaymentGatewayOpeningBalance: vi.fn(),
    deletePaymentGatewayOpeningBalance: vi.fn(),
    markPaymentGatewaySettlementBooks: vi.fn(),
    markPaymentGatewayFeeBooks: vi.fn(),
    getPaymentGatewayStatement: vi.fn(),
    downloadPaymentGatewayStatement: vi.fn(),
}));

const STATE = {
    reducer: {
        auth: { role: 'system_user', id: 7 },
        services: {
            services: {
                data: [
                    {
                        serviceCategory: 'Accounting',
                        hasAccess: true,
                        services: [
                            {
                                category: 'Ledgers',
                                hasAccess: true,
                                services: [
                                    { service: 'Payment Gateways', hasAccess: true, update: true },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
    },
};

const POSTED = { state: 'posted' as const, note: null, detail: null };
const NOT_RECORDED = { state: 'notPosted' as const, note: 'Not recorded yet', detail: null };

const BANK = {
    gatewayAccountId: 'banks',
    gatewayName: 'Banks',
    accountType: null,
    received: 25000.5,
    transferCount: 2,
    lastTransferDate: '2026-10-20',
    awaitingJournalCount: 0,
    accountCount: 2,
};

const ACCOUNTS = [
    {
        bankAccountId: '4567000000000999',
        bankName: 'HDFC Current Account',
        received: 20000,
        transferCount: 1,
    },
    {
        bankAccountId: '4567000000000888',
        bankName: 'ICICI Current Account',
        received: 5000.5,
        transferCount: 1,
    },
];

const SUMMARY = {
    received: 4000,
    transferCount: 1,
    lastTransferDate: '2026-10-20',
    receivedToDate: 25000.5,
    awaitingJournalCount: 1,
    awaitingJournalAmount: 999,
    accounts: ACCOUNTS,
};

const ROWS = [
    {
        id: 7,
        corporateTxnId: '1790073500101',
        transactionDate: '2026-10-05T10:00:00.000Z',
        subscriberName: 'Al Rams Trading',
        service: 'Peko Growth',
        paymentMode: 'BANK_TRANSFER',
        bankAccountId: '4567000000000999',
        bankName: 'HDFC Current Account',
        totalAmount: 11999,
        bankAmount: 11999,
        awaitingJournal: false,
        saleInBooks: true,
        status: 'SUCCESS',
        posting: POSTED,
    },
    {
        id: 8,
        corporateTxnId: '1790073500202',
        transactionDate: '2026-10-19T10:00:00.000Z',
        subscriberName: 'Gulf Reach',
        service: 'Peko Plus',
        paymentMode: 'BANK_TRANSFER',
        bankAccountId: null,
        bankName: null,
        totalAmount: 999,
        bankAmount: 999,
        awaitingJournal: true,
        saleInBooks: false,
        status: 'SUCCESS',
        posting: NOT_RECORDED,
    },
];

const GATEWAY = {
    gatewayAccountId: '4567000000000777',
    gatewayName: 'Cashfree',
    accountType: 'bank',
    collected: 20000,
    received: 15000,
    paid: 1200,
    fees: 400,
    opening: 0,
    outstanding: 4600,
};

const dispatch = vi.fn();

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
    (useAppDispatch as unknown as Mock).mockReturnValue(dispatch);
    (getPaymentGatewayList as Mock).mockResolvedValue({
        gateways: [GATEWAY],
        recordsTotal: 1,
        page: 1,
        itemsPerPage: 10,
        kpis: {
            totalGateways: 1,
            outstandingTotal: 4600,
            awaitingSettlement: 1,
            collectedThisMonth: 20000,
            receivedThisMonth: 15000,
        },
        generatedAt: '2026-09-23T08:30:00.000Z',
        cached: true,
    });
    (getBankTransferLedger as Mock).mockResolvedValue({ bank: BANK, summary: SUMMARY });
    (getBankTransferTransactions as Mock).mockResolvedValue({
        entries: ROWS,
        recordsTotal: 2,
        page: 1,
        itemsPerPage: 10,
    });
});

const renderList = () =>
    render(
        <MemoryRouter>
            <PaymentGatewayLedgerList />
        </MemoryRouter>
    );

const renderDetail = (url: string, Page = BankTransferLedgerDetail) => {
    const setPanel = vi.fn();
    render(
        <AccountingShellProvider value={setPanel}>
            <MemoryRouter initialEntries={[url]}>
                <Routes>
                    <Route
                        path="/system-user/accounting/payment-gateways/:id/:tab?"
                        element={<Page />}
                    />
                </Routes>
            </MemoryRouter>
        </AccountingShellProvider>
    );
    return setPanel;
};

const lastPanel = (setPanel: Mock): DrillPanel | null => {
    const calls = setPanel.mock.calls.filter(([value]) => value !== null);
    return calls.length ? calls[calls.length - 1][0] : null;
};

const BANKS_PATH = '/system-user/accounting/payment-gateways/banks/transactions';

describe('the Banks line on the gateways list', () => {
    it('sits above the gateways with what came in, no settlement figures and a direct-to-bank status', async () => {
        renderList();

        expect(await screen.findByText('Banks')).toBeInTheDocument();
        expect(screen.getByText('Direct bank transfers · 2 accounts')).toBeInTheDocument();
        expect(screen.getByText('₹ 25,000.50')).toBeInTheDocument();
        expect(screen.getByText('Direct to bank')).toBeInTheDocument();
        expect(screen.getAllByText('—')).toHaveLength(3);

        const names = screen.getAllByText(/^(Banks|Cashfree)$/).map(node => node.textContent);
        expect(names).toEqual(['Banks', 'Cashfree']);
    });

    it('opens the Banks profile when the line is clicked', async () => {
        renderList();

        fireEvent.click(await screen.findByText('Banks'));

        expect(navigateMock).toHaveBeenCalledWith(BANKS_PATH);
    });

    it('warns on the line while a transfer-paid order still waits for its entry', async () => {
        (getBankTransferLedger as Mock).mockResolvedValue({
            bank: { ...BANK, awaitingJournalCount: 1 },
            summary: SUMMARY,
        });
        renderList();

        expect(await screen.findByText('Awaiting journal')).toBeInTheDocument();
    });

    it('appears only once a transfer is recorded, and answers a search that names it', () => {
        expect(showBanksLine(BANK, '')).toBe(true);
        expect(showBanksLine(BANK, 'bank')).toBe(true);
        expect(showBanksLine(BANK, 'cashfree')).toBe(false);
        expect(showBanksLine({ ...BANK, transferCount: 0 }, '')).toBe(false);
        expect(showBanksLine({ ...BANK, transferCount: 0, awaitingJournalCount: 2 }, '')).toBe(
            true
        );
        expect(showBanksLine(null, '')).toBe(false);
    });

    it('stays off the list until the first transfer', async () => {
        (getBankTransferLedger as Mock).mockResolvedValue({
            bank: { ...BANK, transferCount: 0, awaitingJournalCount: 0 },
            summary: { ...SUMMARY, transferCount: 0, awaitingJournalCount: 0 },
        });
        renderList();

        expect(await screen.findByText('Cashfree')).toBeInTheDocument();
        expect(screen.queryByText('Banks')).toBeNull();
    });
});

describe('the Banks profile', () => {
    it('reads the summary over the dates chosen and keeps the standing figures apart', async () => {
        renderDetail(BANKS_PATH);

        expect(await screen.findByText('₹ 4,000.00')).toBeInTheDocument();
        expect(screen.getByText('Received via Bank')).toBeInTheDocument();
        expect(screen.getByText('Received To Date')).toBeInTheDocument();
        expect(screen.getByText('₹ 25,000.50')).toBeInTheDocument();
        expect(screen.getByText('Awaiting Journal')).toBeInTheDocument();
        expect(screen.getByText('20 Oct 2026')).toBeInTheDocument();
        expect(
            screen.getByText(/Received To Date and Awaiting Journal are standing figures/)
        ).toBeInTheDocument();
        expect(getBankTransferLedger).toHaveBeenCalledWith(
            expect.objectContaining({
                userId: 7,
                userType: 'system_user',
                from: expect.any(String),
                to: expect.any(String),
            })
        );
    });

    it('lists every transfer with its bank account and marks the one still awaiting its entry', async () => {
        renderDetail(BANKS_PATH);

        expect(await screen.findByText('1790073500101')).toBeInTheDocument();
        expect(screen.getByText('HDFC Current Account')).toBeInTheDocument();
        expect(screen.getByText('Al Rams Trading')).toBeInTheDocument();
        expect(screen.getByText('Peko Growth')).toBeInTheDocument();
        expect(screen.getAllByText('₹ 11,999.00')).toHaveLength(2);
        expect(screen.getAllByText('₹ 999.00')).toHaveLength(2);
        expect(screen.getByText('awaiting entry')).toBeInTheDocument();
        expect(screen.getAllByText('Success')).toHaveLength(2);
        expect(screen.getByText('Bank Transfers')).toBeInTheDocument();
        expect(getBankTransferTransactions).toHaveBeenCalledWith(
            expect.objectContaining({ page: 1, itemsPerPage: 10 })
        );
    });

    it('registers the drill panel as Banks with its orders and its Postpaid bills', async () => {
        const setPanel = renderDetail(BANKS_PATH);

        await screen.findByText('1790073500101');

        const panel = lastPanel(setPanel);
        expect(panel).toMatchObject({
            title: 'Banks',
            subtitle: 'Direct bank transfers',
            status: { label: 'Direct to bank', tone: 'neutral' },
            activeKey: 'transactions',
            backLabel: 'All gateways',
        });
        expect(panel?.tabs.map(tab => [tab.key, tab.label])).toEqual([
            ['transactions', 'Transactions'],
            ['postpaid', 'Postpaid Bills'],
        ]);
    });

    it('narrows the table by status and by bank account on the server', async () => {
        renderDetail(BANKS_PATH);
        await screen.findByText('1790073500101');

        fireEvent.mouseDown(screen.getByText('All bank accounts'));
        fireEvent.click(await screen.findByText('ICICI Current Account'));

        await waitFor(() =>
            expect(getBankTransferTransactions).toHaveBeenLastCalledWith(
                expect.objectContaining({ bankAccountId: '4567000000000888', page: 1 })
            )
        );

        fireEvent.mouseDown(screen.getByText('All statuses'));
        fireEvent.click(await screen.findByText('Refunded'));

        await waitFor(() =>
            expect(getBankTransferTransactions).toHaveBeenLastCalledWith(
                expect.objectContaining({ status: 'refunded', bankAccountId: '4567000000000888' })
            )
        );
    });

    it('exports the table with the filters shown', async () => {
        (downloadBankTransferTransactions as Mock).mockResolvedValue(new Blob(['x']));
        renderDetail(BANKS_PATH);
        await screen.findByText('1790073500101');

        fireEvent.click(screen.getByText('Export Excel'));

        await waitFor(() =>
            expect(downloadBankTransferTransactions).toHaveBeenCalledWith(
                expect.objectContaining({ format: 'excel', userId: 7 })
            )
        );
    });

    it('says so when nothing came in by bank in the period', async () => {
        (getBankTransferTransactions as Mock).mockResolvedValue({
            entries: [],
            recordsTotal: 0,
            page: 1,
            itemsPerPage: 10,
        });
        renderDetail(BANKS_PATH);

        expect(await screen.findByText('No bank transfers in this period.')).toBeInTheDocument();
    });

    it('opens on the dates a dashboard card links with', async () => {
        renderDetail(`${BANKS_PATH}?from=2026-10-01&to=2026-10-31`);

        await screen.findByText('1790073500101');

        expect(getBankTransferLedger).toHaveBeenCalledWith(
            expect.objectContaining({ from: '2026-10-01', to: '2026-10-31' })
        );
        expect(getBankTransferTransactions).toHaveBeenCalledWith(
            expect.objectContaining({ from: '2026-10-01', to: '2026-10-31' })
        );
    });

    it('sends an unknown tab back to the transactions', async () => {
        renderDetail('/system-user/accounting/payment-gateways/banks/settlements');

        expect(await screen.findByTestId('navigate')).toHaveTextContent(BANKS_PATH);
    });

    it('is what the gateway path opens for the banks id, without asking for a gateway', async () => {
        renderDetail(BANKS_PATH, PaymentGatewayLedgerDetail);

        expect(await screen.findByText('Bank Transfers')).toBeInTheDocument();
        expect(getPaymentGatewayDetail).not.toHaveBeenCalled();
    });
});

describe('the summary strip', () => {
    it('names its figures in the order the screen shows them', () => {
        expect(bankSummaryItems(SUMMARY).map(item => [item.label, item.value])).toEqual([
            ['Received via Bank', '₹ 4,000.00'],
            ['Transfers', '1'],
            ['Awaiting Journal', '1'],
            ['Received To Date', '₹ 25,000.50'],
            ['Last Transfer', '20 Oct 2026'],
            ['Bank Accounts', '2'],
        ]);
        expect(bankSummaryItems(SUMMARY)[2].tone).toBe('warning');
        expect(
            bankSummaryItems({ ...SUMMARY, awaitingJournalCount: 0, lastTransferDate: null })[4]
                .value
        ).toBe('None yet');
    });
});
