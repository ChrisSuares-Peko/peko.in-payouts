import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import usePostpaidBills from '../../hooks/usePostpaidBills';
import usePostpaidTransactions from '../../hooks/usePostpaidTransactions';
import usePostpaidWallet from '../../hooks/usePostpaidWallet';
import PostpaidDashboard from '../../pages/PostpaidDashboard';
import { CreditTransaction, PostpaidWallet } from '../../types';
import { installMatchMedia } from '../fixtures/application';

const mockAuth = {
    role: 'corporate',
    id: 11,
    username: 'PEKO0042',
    subCorporateId: 0 as number | null,
};

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) => selector({ reducer: { auth: mockAuth } }),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../hooks/usePostpaidWallet', () => ({ default: vi.fn() }));
vi.mock('../../hooks/usePostpaidTransactions', () => ({ default: vi.fn() }));
vi.mock('../../hooks/usePostpaidBills', () => ({ default: vi.fn() }));
vi.mock('@components/atomic/GenericTable', () => ({
    default: ({ columns, dataSource, loading, locale }: any) => {
        if (loading) return <div data-testid="table-loading" />;
        if (!dataSource?.length) return <div data-testid="empty-state">{locale?.emptyText}</div>;
        return (
            <div data-testid="generic-table">
                {dataSource.map((row: any) => (
                    <div key={row.id} data-testid={`row-${row.id}`}>
                        {columns.map((col: any) => (
                            <div key={col.key} data-testid={`cell-${col.key}-${row.id}`}>
                                {col.render
                                    ? col.render(row[col.dataIndex], row)
                                    : row[col.dataIndex]}
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        );
    },
}));

const wallet = (over: Partial<PostpaidWallet> = {}): PostpaidWallet => ({
    id: '7',
    status: 'active',
    frozenReason: null,
    currency: 'INR',
    creditLimit: '50000.00',
    usedAmount: '2373.75',
    holdAmount: '100.00',
    available: '47526.25',
    unbilledAmount: '2373.75',
    totalDue: '0.00',
    creditBalance: '0.00',
    autopayEnabled: false,
    paymentMethod: 'bankTransfer',
    autopayCard: null,
    currentMonth: {
        billMonth: '2026-11',
        amount: '2373.75',
        transactionCount: 6,
        periodEnd: '2026-11-30',
        issueDate: '2026-12-01',
        dueDate: '2026-12-05',
    },
    billingDay: 1,
    nextBillOn: '2026-12-01',
    overdueBill: null,
    pendingPayments: { count: 0, amount: '0.00', billMonth: null, overSla: false },
    eligibleServices: [
        { key: 'bbps_utility_electricity', label: 'bbps_utility_electricity' },
        { key: 'gift-card', label: 'gift-card' },
    ],
    activatedAt: '2026-11-20T06:00:00.000Z',
    ...over,
});

const rows: CreditTransaction[] = [
    {
        id: '106',
        type: 'purchase',
        status: 'completed',
        amount: '623.75',
        balanceAfter: '2373.75',
        createdAt: '2026-11-19T09:17:00.000Z',
        service: 'bbps_utility_electricity',
        serviceLabel: 'bbps_utility_electricity',
        description: 'Tata Power, electricity',
        referenceId: 'others:ORD-106',
        billId: null,
        billMonth: '2026-11',
    },
    {
        id: '107',
        type: 'refund',
        status: 'completed',
        amount: '120.00',
        balanceAfter: '2253.75',
        createdAt: '2026-11-20T09:17:00.000Z',
        service: 'gift-card',
        serviceLabel: 'gift-card',
        description: null,
        referenceId: 'travel:ORD-1#RF-1',
        billId: null,
        billMonth: '2026-11',
    },
];

const givenWallet = (value: PostpaidWallet | null, loadFailed = false) =>
    (usePostpaidWallet as unknown as Mock).mockReturnValue({
        wallet: value,
        isLoading: false,
        loadFailed,
        refetch: vi.fn(),
    });

const renderPage = () =>
    render(
        <MemoryRouter initialEntries={['/postpaid/dashboard']}>
            <Routes>
                <Route path="/postpaid/dashboard" element={<PostpaidDashboard />} />
                <Route path="/postpaid" element={<p>entry page</p>} />
                <Route path="/postpaid/bills/:billMonth" element={<p>bill page</p>} />
            </Routes>
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.subCorporateId = 0;
    installMatchMedia();
    givenWallet(wallet());
    (usePostpaidBills as unknown as Mock).mockReturnValue({
        rows: [],
        count: 0,
        isLoading: false,
        refetch: vi.fn(),
    });
    (usePostpaidTransactions as unknown as Mock).mockReturnValue({
        rows,
        count: 2,
        isLoading: false,
        refetch: vi.fn(),
    });
});

describe('PostpaidDashboard', () => {
    it('shows the limit, the month so far, the next payment and the transactions', () => {
        renderPage();

        expect(screen.getByText('Peko Postpaid')).toBeInTheDocument();
        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.getByText('Bank transfer')).toBeInTheDocument();
        expect(screen.getByText('Credit limit')).toBeInTheDocument();
        expect(screen.getAllByText('₹ 50,000.00').length).toBeGreaterThan(0);
        expect(screen.getByText('₹ 47,526.25')).toBeInTheDocument();
        expect(screen.getByText('November bill so far, 6 transactions')).toBeInTheDocument();
        expect(screen.getByText('Next payment, by bank transfer')).toBeInTheDocument();
        expect(
            screen.getByText(
                /November 2026 bill\. It closes on 30 Nov 2026, is issued on 01 Dec 2026 and is due on 05 Dec 2026\./
            )
        ).toBeInTheDocument();
        expect(screen.getByText(/Used ₹ 2,473\.75 of ₹ 50,000\.00/)).toBeInTheDocument();
        expect(screen.getByText('Tata Power, electricity')).toBeInTheDocument();
        expect(screen.getByText('Electricity')).toBeInTheDocument();
        expect(screen.getByText('-₹ 120.00')).toBeInTheDocument();
        expect(screen.getAllByText('Completed')).toHaveLength(2);
        expect(screen.getByText('Monthly statements')).toBeInTheDocument();
        expect(screen.queryByText('Manage autopay')).not.toBeInTheDocument();
        expect(screen.getByText('Pay early')).toBeInTheDocument();
        expect(screen.getByText('View bill')).toBeInTheDocument();
    });

    it('shows the total due instead of the next payment date, or the credit balance', () => {
        givenWallet(wallet({ totalDue: '3373.75' }));
        const { unmount } = renderPage();
        expect(screen.getByText('Total due, by bank transfer')).toBeInTheDocument();
        expect(screen.getByText('₹ 3,373.75')).toBeInTheDocument();
        expect(screen.queryByText('Next payment, by bank transfer')).not.toBeInTheDocument();
        unmount();

        givenWallet(wallet({ creditBalance: '500.00' }));
        renderPage();
        expect(screen.getByText('Credit balance, applied to your next bill')).toBeInTheDocument();
        expect(screen.getByText('₹ 500.00')).toBeInTheDocument();
    });

    it('hides the pay actions from a sub-user', () => {
        mockAuth.subCorporateId = 3;
        givenWallet(
            wallet({
                status: 'frozen',
                frozenReason: 'overdue',
                overdueBill: {
                    id: '9',
                    billMonth: '2026-10',
                    totalAmount: '12350.00',
                    paidAmount: '0.00',
                    dueDate: '2026-11-05',
                    status: 'overdue',
                },
            })
        );
        renderPage();

        expect(screen.getByText('Postpaid is paused')).toBeInTheDocument();
        expect(screen.queryByText('Pay early')).not.toBeInTheDocument();
        expect(screen.queryByText('Pay bill')).not.toBeInTheDocument();
    });

    it('sends the search text to the transactions hook and resets the page', () => {
        renderPage();

        const input = screen.getByPlaceholderText('Search transactions');
        fireEvent.change(input, { target: { value: ' tata ' } });
        fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 });

        const { calls } = (usePostpaidTransactions as unknown as Mock).mock;
        expect(calls[calls.length - 1][0]).toEqual({
            service: '',
            from: '',
            to: '',
            q: 'tata',
            page: 1,
            itemsPerPage: 10,
        });
    });

    it('warns about the overdue bill on a paused account', () => {
        givenWallet(
            wallet({
                status: 'frozen',
                frozenReason: 'overdue',
                overdueBill: {
                    id: '9',
                    billMonth: '2026-10',
                    totalAmount: '12350.00',
                    paidAmount: '0.00',
                    dueDate: '2026-11-05',
                    status: 'overdue',
                },
            })
        );
        renderPage();

        expect(screen.getByText('Paused')).toBeInTheDocument();
        expect(screen.getByText('Postpaid is paused')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Your October bill of ₹ 12,350.00 was due on 05 Nov 2026. Pay it to use Postpaid again.'
            )
        ).toBeInTheDocument();
    });

    it('shows the transfer under verification and leads to its bill', () => {
        givenWallet(
            wallet({
                pendingPayments: {
                    count: 1,
                    amount: '2373.75',
                    billMonth: '2026-11',
                    overSla: false,
                },
            })
        );
        renderPage();

        expect(screen.getByText('Payment under verification')).toBeInTheDocument();
        expect(
            screen.getByText(
                'We’re checking your transfer of ₹ 2,373.75 against the bank credit. This usually takes one business day.'
            )
        ).toBeInTheDocument();
        fireEvent.click(screen.getByText('View payment'));
        expect(screen.getByText('bill page')).toBeInTheDocument();
    });

    it('says the verification is late once it passes the one business day promise', () => {
        givenWallet(
            wallet({
                pendingPayments: {
                    count: 1,
                    amount: '2373.75',
                    billMonth: '2026-11',
                    overSla: true,
                },
            })
        );
        renderPage();

        expect(
            screen.getByText(
                'We’re checking your transfer of ₹ 2,373.75 against the bank credit. This is taking longer than our usual one business day. We’re on it.'
            )
        ).toBeInTheDocument();
    });

    it('tells a paused account its payment is being verified instead of asking it to pay', () => {
        givenWallet(
            wallet({
                status: 'frozen',
                frozenReason: 'overdue',
                overdueBill: {
                    id: '9',
                    billMonth: '2026-10',
                    totalAmount: '12350.00',
                    paidAmount: '0.00',
                    dueDate: '2026-11-05',
                    status: 'overdue',
                },
                pendingPayments: {
                    count: 2,
                    amount: '12350.00',
                    billMonth: '2026-10',
                    overSla: false,
                },
            })
        );
        renderPage();

        expect(
            screen.getByText('Postpaid is paused while we verify your payment')
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                'We’re checking your 2 transfers totalling ₹ 12,350.00 against the bank credit. This usually takes one business day. Postpaid resumes once the October bill is settled.'
            )
        ).toBeInTheDocument();
        expect(screen.queryByText('Pay bill')).not.toBeInTheDocument();
        expect(screen.getByText('View payment')).toBeInTheDocument();
    });

    it('sends a corporate without an account back to the entry and offers a retry on failure', () => {
        givenWallet(null);
        const { unmount } = renderPage();
        expect(screen.getByText('entry page')).toBeInTheDocument();
        unmount();

        givenWallet(null, true);
        renderPage();
        expect(screen.getByText('We couldn’t load your Postpaid balance')).toBeInTheDocument();
    });
});
