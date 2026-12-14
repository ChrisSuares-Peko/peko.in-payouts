import '@testing-library/jest-dom/vitest';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Mock, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    getPostpaidBill,
    getPostpaidBills,
    getPostpaidStatement,
    getPostpaidTransactions,
} from '../api/subscriberPostpaid';
import { postpaidBillPill } from '../components/ledgers/postpaid/postpaidColumns';
import { postpaidPostingLink } from '../components/ledgers/postpaid/PostpaidStatementPanel';
import SubscriberPostpaidPanel from '../components/ledgers/postpaid/SubscriberPostpaidPanel';

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));

vi.mock('../api/subscriberPostpaid', () => ({
    getPostpaidTransactions: vi.fn(),
    getPostpaidBills: vi.fn(),
    getPostpaidBill: vi.fn(),
    getPostpaidStatement: vi.fn(),
    downloadPostpaidList: vi.fn(),
    downloadPostpaidBill: vi.fn(),
    downloadPostpaidStatement: vi.fn(),
}));

vi.mock('../api/subscriberLedger', () => ({ downloadSubscriberOrderDocument: vi.fn() }));

const STATE = { reducer: { auth: { role: 'system_user', id: 7 } } };
const RANGE = { from: '2026-11-01', to: '2026-11-30' };

const BILL = {
    id: '8',
    billMonth: '2026-11',
    periodStart: '2026-11-01',
    periodEnd: '2026-11-30',
    totalAmount: '1180.00',
    paidAmount: '180.00',
    amountDue: '1000.00',
    dueDate: '2026-12-21',
    status: 'partiallyPaid' as const,
    paidAt: null,
    daysLate: null,
    transactionCount: 1,
};

const renderPanel = (view?: string) =>
    render(
        <MemoryRouter initialEntries={[`/subscribers/99/postpaid${view ? `?view=${view}` : ''}`]}>
            <SubscriberPostpaidPanel credentialId="99" subscriberName="Acme" range={RANGE} />
        </MemoryRouter>
    );

const realGetComputedStyle = window.getComputedStyle.bind(window);
beforeAll(() => {
    window.getComputedStyle = ((element: Element) =>
        realGetComputedStyle(element)) as typeof window.getComputedStyle;
});

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) => selector(STATE));
    (useAppDispatch as unknown as Mock).mockReturnValue(vi.fn());
    (getPostpaidTransactions as Mock).mockResolvedValue({
        entries: [
            {
                id: 41,
                corporateTxnId: '1787561688848',
                transactionDate: '2026-11-02T06:00:00.000Z',
                service: 'Peko Plans',
                orderAmount: 1180,
                discount: 0,
                paidFromWallet: null,
                paidViaGateway: 0,
                paidViaBank: null,
                paidViaPostpaid: 1180,
                status: 'SUCCESS',
                paymentMode: 'POSTPAID',
                receiptAvailable: true,
                posting: { state: 'posted', note: null, detail: null },
            },
        ],
        recordsTotal: 1,
    });
    (getPostpaidBills as Mock).mockResolvedValue({
        entries: [BILL],
        recordsTotal: 1,
        totalDue: '1000.00',
    });
    (getPostpaidBill as Mock).mockResolvedValue({
        statement: {
            bill: BILL,
            summary: {
                newCharges: '1180.00',
                creditApplied: '0.00',
                paymentsReceived: [{ date: '2026-12-05', amount: '180.00' }],
            },
            transactions: [
                {
                    id: '1',
                    type: 'purchase',
                    amount: '1180.00',
                    createdAt: '2026-11-02T06:00:00.000Z',
                    serviceLabel: 'purchase_subscription',
                    description: 'Plan 1787561688848',
                },
            ],
            lateFee: '0.00',
            totalDue: '1000.00',
        },
    });
    (getPostpaidStatement as Mock).mockResolvedValue({
        subscriberName: 'Acme',
        openingBalance: 0,
        totalDebit: 1180,
        totalCredit: 180,
        closingBalance: 1000,
        entries: [],
        recordsTotal: 0,
        truncated: false,
    });
});

describe('the subscriber Postpaid section', () => {
    it('opens on the orders paid from Postpaid in the page range', async () => {
        renderPanel();

        expect(await screen.findByText('Postpaid Transactions')).toBeInTheDocument();
        expect(screen.getByText('Bills')).toBeInTheDocument();
        expect(screen.getByText('Statement of Accounts')).toBeInTheDocument();
        await waitFor(() =>
            expect(getPostpaidTransactions).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 7,
                    userType: 'system_user',
                    credentialId: '99',
                    from: '2026-11-01',
                    to: '2026-11-30',
                    page: 1,
                })
            )
        );
        expect(await screen.findByText('1787561688848')).toBeInTheDocument();
        expect(screen.getByLabelText('Download Receipt for 1787561688848')).toBeInTheDocument();
    });

    it('lists the bills and opens one with its charges and payments', async () => {
        renderPanel('bills');

        expect(await screen.findByText('Postpaid Bills')).toBeInTheDocument();
        fireEvent.click(await screen.findByLabelText('Open the Postpaid bill for 2026-11'));

        expect(await screen.findByText('Postpaid bill 2026-11')).toBeInTheDocument();
        expect(getPostpaidBill).toHaveBeenCalledWith({
            userId: 7,
            userType: 'system_user',
            credentialId: '99',
            billMonth: '2026-11',
        });
        expect(await screen.findByText('Plan 1787561688848')).toBeInTheDocument();
        expect(screen.getByText('Charges on this bill')).toBeInTheDocument();
        expect(screen.getByText('Payments received')).toBeInTheDocument();
    });

    it('loads the statement for the range', async () => {
        renderPanel('statement-of-accounts');

        await waitFor(() =>
            expect(getPostpaidStatement).toHaveBeenCalledWith(
                expect.objectContaining({
                    credentialId: '99',
                    from: '2026-11-01',
                    to: '2026-11-30',
                })
            )
        );
        expect(screen.getByText(/raises what the subscriber owes/)).toBeInTheDocument();
    });
});

describe('Postpaid helpers', () => {
    it('links only purchase and refund lines to the manual journal', () => {
        expect(postpaidPostingLink({ type: 'Purchase', reference: '1787' })).toContain('1787');
        expect(postpaidPostingLink({ type: 'Refund', reference: '1787' })).toContain('1787');
        expect(postpaidPostingLink({ type: 'Payment', reference: 'UTR123456' })).toBeNull();
        expect(postpaidPostingLink({ type: 'Late fee', reference: null })).toBeNull();
    });

    it('words each bill status', () => {
        expect(postpaidBillPill('open')).toEqual({ label: 'Open', tone: 'neutral' });
        expect(postpaidBillPill('partiallyPaid')).toEqual({
            label: 'Partly paid',
            tone: 'warning',
        });
        expect(postpaidBillPill('paid')).toEqual({ label: 'Paid', tone: 'success' });
        expect(postpaidBillPill('overdue')).toEqual({ label: 'Overdue', tone: 'danger' });
    });
});
