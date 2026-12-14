import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import usePostpaidBills from '../../hooks/usePostpaidBills';
import usePostpaidTransactions from '../../hooks/usePostpaidTransactions';
import usePostpaidWallet from '../../hooks/usePostpaidWallet';
import BillsPage from '../../pages/BillsPage';
import TransactionsPage from '../../pages/TransactionsPage';
import { PostpaidWallet } from '../../types';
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
    default: ({ dataSource, locale }: any) =>
        dataSource?.length ? (
            <div data-testid="generic-table">{dataSource.length} rows</div>
        ) : (
            <div data-testid="empty-state">{locale?.emptyText}</div>
        ),
}));

const wallet: PostpaidWallet = {
    id: '7',
    status: 'active',
    frozenReason: null,
    currency: 'INR',
    creditLimit: '50000.00',
    usedAmount: '0.00',
    holdAmount: '0.00',
    available: '50000.00',
    unbilledAmount: '0.00',
    totalDue: '0.00',
    creditBalance: '0.00',
    autopayEnabled: false,
    paymentMethod: 'bankTransfer',
    autopayCard: null,
    currentMonth: {
        billMonth: '2026-11',
        amount: '0.00',
        transactionCount: 0,
        periodEnd: '2026-11-30',
        issueDate: '2026-12-01',
        dueDate: '2026-12-05',
    },
    billingDay: 1,
    nextBillOn: '2026-12-01',
    overdueBill: null,
    pendingPayments: { count: 0, amount: '0.00', billMonth: null, overSla: false },
    eligibleServices: [],
    activatedAt: '2026-11-20T06:00:00.000Z',
};

const renderAt = (path: string) =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/postpaid/bills" element={<BillsPage />} />
                <Route path="/postpaid/transactions" element={<TransactionsPage />} />
                <Route path="/postpaid" element={<p>entry page</p>} />
            </Routes>
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    installMatchMedia();
    (usePostpaidWallet as unknown as Mock).mockReturnValue({
        wallet,
        isLoading: false,
        loadFailed: false,
        refetch: vi.fn(),
    });
    (usePostpaidBills as unknown as Mock).mockReturnValue({
        rows: [],
        count: 0,
        totalDue: '0.00',
        isLoading: false,
        refetch: vi.fn(),
    });
    (usePostpaidTransactions as unknown as Mock).mockReturnValue({
        rows: [],
        count: 0,
        isLoading: false,
        refetch: vi.fn(),
    });
});

describe('Postpaid listing pages', () => {
    it('lists the bills with their statements', () => {
        renderAt('/postpaid/bills');

        expect(screen.getByText('Bills and statements')).toBeInTheDocument();
        expect(screen.getByText('Monthly bills')).toBeInTheDocument();
        expect(screen.getByTestId('empty-state')).toBeInTheDocument();
        expect(screen.queryByText(/Total due/)).not.toBeInTheDocument();
    });

    it('sums what is due across the unpaid bills above the list', () => {
        (usePostpaidBills as unknown as Mock).mockReturnValue({
            rows: [],
            count: 0,
            totalDue: '1400.00',
            isLoading: false,
            refetch: vi.fn(),
        });
        renderAt('/postpaid/bills');

        expect(
            screen.getByText('Total due ₹ 1,400.00 across your unpaid bills.')
        ).toBeInTheDocument();
        expect(screen.getByText('Pay now')).toBeInTheDocument();
    });

    it('lists the transactions', () => {
        renderAt('/postpaid/transactions');

        expect(screen.getByText('Postpaid transactions')).toBeInTheDocument();
        expect(screen.getByText('Transactions')).toBeInTheDocument();
        expect(screen.getByTestId('empty-state')).toBeInTheDocument();
    });

    it('sends a corporate without an account to the entry page', () => {
        (usePostpaidWallet as unknown as Mock).mockReturnValue({
            wallet: null,
            isLoading: false,
            loadFailed: false,
            refetch: vi.fn(),
        });
        renderAt('/postpaid/bills');

        expect(screen.getByText('entry page')).toBeInTheDocument();
    });
});
