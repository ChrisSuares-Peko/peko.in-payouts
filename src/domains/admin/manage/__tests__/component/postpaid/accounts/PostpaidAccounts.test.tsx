import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import PostpaidAccounts from '../../../../component/postpaid/accounts/PostpaidAccounts';
import usePostpaidAccounts from '../../../../hooks/postpaid/usePostpaidAccounts';
import { PostpaidAccountRow } from '../../../../types/postpaid/accounts';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => mockNavigate,
}));

vi.mock('../../../../hooks/postpaid/usePostpaidAccounts', () => ({ default: vi.fn() }));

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

const row = (over: Partial<PostpaidAccountRow> = {}): PostpaidAccountRow => ({
    id: '7',
    corporateId: '42',
    corporate: {
        id: '42',
        name: 'Orbit Travels Pvt Ltd',
        contactPersonName: 'Ananya',
        email: 'a@orbit.in',
        mobileNo: null,
        username: '100001264',
    },
    status: 'frozen',
    frozenReason: 'overdue',
    creditLimit: '40000.00',
    usedAmount: '12350.00',
    holdAmount: '0.00',
    available: '27650.00',
    currency: 'INR',
    score: 55,
    tier: 'Standard',
    autopayEnabled: false,
    paymentMethod: 'bankTransfer',
    ruleEngineId: '3',
    billingDay: 12,
    nextBillOn: '2026-12-12',
    createdAt: '2026-11-20T06:00:00.000Z',
    updatedAt: '2026-11-25T06:00:00.000Z',
    currentBill: {
        id: '9',
        billMonth: '2026-10',
        issued: true,
        status: 'overdue',
        totalAmount: '12350.00',
        paidAmount: '0.00',
        amountDue: '12350.00',
        dueDate: '2026-11-05',
        daysLate: null,
        spendSoFar: null,
    },
    mandate: null,
    pendingApprovalId: null,
    ...over,
});

const counts = {
    all: 18,
    active: 16,
    frozen: 2,
    suspended: 0,
    closed: 0,
    frozenOverdue: 1,
    frozenManual: 1,
};
const totals = { totalLimit: '1485000.00', used: '392640.50', onHold: '2000.00' };

const givenRows = (tableData: PostpaidAccountRow[]) =>
    (usePostpaidAccounts as unknown as Mock).mockReturnValue({
        isLoading: false,
        tableData,
        count: tableData.length,
        counts,
        totals,
        refetch: vi.fn(),
    });

const renderPage = (path = '/') =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <PostpaidAccounts />
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    givenRows([
        row(),
        row({
            id: '8',
            corporate: {
                id: '43',
                name: 'Greenleaf Pharma Pvt Ltd',
                contactPersonName: null,
                email: null,
                mobileNo: null,
                username: '100001265',
            },
            corporateId: '43',
            status: 'active',
            frozenReason: null,
            creditLimit: '250000.00',
            usedAmount: '220000.00',
            available: '30000.00',
            score: 84,
            tier: 'Premium',
            autopayEnabled: true,
            paymentMethod: 'autopay',
            currentBill: {
                id: null,
                billMonth: '2026-11',
                issued: false,
                status: null,
                totalAmount: null,
                paidAmount: null,
                amountDue: null,
                dueDate: '2026-12-05',
                issueDate: '2026-12-01',
                daysLate: null,
                spendSoFar: '220000.00',
            },
            mandate: { cardBrand: 'Visa', last4: '4417', status: 'active' },
            pendingApprovalId: '19',
        }),
        row({
            id: '9',
            status: 'active',
            frozenReason: null,
            usedAmount: '0.00',
            available: '40000.00',
            currentBill: null,
        }),
    ]);
});

describe('PostpaidAccounts', () => {
    it('shows the stat cards and the tab counts', () => {
        renderPage();

        expect(screen.getByText('Active accounts')).toBeInTheDocument();
        expect(screen.getByText('2 more are paused')).toBeInTheDocument();
        expect(screen.getByText('1 overdue bill · 1 by an admin')).toBeInTheDocument();
        expect(screen.getByText('₹ 14,85,000.00')).toBeInTheDocument();
        expect(screen.getByText('Across 18 accounts')).toBeInTheDocument();
        expect(screen.getByText('₹ 3,92,640.50')).toBeInTheDocument();
        expect(screen.getByText('26% of all limits')).toBeInTheDocument();
        expect(screen.getByText('18')).toBeInTheDocument();
        expect((usePostpaidAccounts as unknown as Mock).mock.calls[0][0]).toEqual({
            status: '',
            paymentMethod: '',
            searchText: '',
            page: 1,
            itemsPerPage: 10,
        });
    });

    it('names a corporate with no company name by its Peko account number, and only once', () => {
        givenRows([
            row({
                corporate: {
                    id: '42',
                    name: null,
                    contactPersonName: null,
                    email: null,
                    mobileNo: null,
                    username: '100001264',
                },
            }),
        ]);
        renderPage();

        expect(screen.getAllByText('100001264').length).toBe(1);
        expect(screen.getByText('Standard · score 55')).toBeInTheDocument();
        expect(screen.queryByText('Corporate #42')).not.toBeInTheDocument();
    });

    it('lists usage, the current bill, how they pay and the status note', () => {
        renderPage();

        expect(screen.getAllByText('Orbit Travels Pvt Ltd').length).toBe(2);
        expect(screen.getAllByText('100001264 · Standard · score 55').length).toBe(2);
        expect(screen.getByText('₹ 12,350.00 used · 31%')).toBeInTheDocument();
        expect(screen.getAllByText('₹ 27,650.00').length).toBeGreaterThan(0);
        expect(screen.getByText('Oct 2026')).toBeInTheDocument();
        expect(screen.getByText('Overdue')).toBeInTheDocument();
        expect(screen.getByText('Overdue bill')).toBeInTheDocument();
        expect(screen.queryByTestId('cell-paymentMethod-7')).not.toBeInTheDocument();

        expect(screen.getByText('₹ 2,20,000.00 used · 88%')).toBeInTheDocument();
        expect(screen.getByText('Not issued yet')).toBeInTheDocument();
        expect(screen.queryByText('Autopay · Visa •• 4417')).not.toBeInTheDocument();
        expect(screen.getByText('Limit change waiting')).toBeInTheDocument();
        expect(screen.getByText('– No bills yet')).toBeInTheDocument();
    });

    it('opens on the tab named in the address', () => {
        renderPage('/system-user/postpaid/accounts?tab=frozen');

        expect((usePostpaidAccounts as unknown as Mock).mock.calls[0][0]).toEqual(
            expect.objectContaining({ status: 'frozen', page: 1 })
        );
    });

    it('switches tabs, filters by payment method and searches', () => {
        renderPage();

        fireEvent.click(
            screen.getAllByText('Paused').find(el => el.closest('.ant-tabs-tab')) as Element
        );
        expect(usePostpaidAccounts).toHaveBeenLastCalledWith(
            expect.objectContaining({ status: 'frozen', page: 1 })
        );

        const input = screen.getByPlaceholderText('Search by company, email or GSTIN');
        fireEvent.change(input, { target: { value: ' orbit ' } });
        fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', keyCode: 13 });
        expect(usePostpaidAccounts).toHaveBeenLastCalledWith(
            expect.objectContaining({ searchText: 'orbit' })
        );
    });

    it('opens an account from its row button', () => {
        renderPage();

        fireEvent.click(within(screen.getByTestId('cell-action-7')).getByText('Open'));

        expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/accounts/7');
    });

    it('shows the empty state of the tab', () => {
        givenRows([]);
        renderPage();

        expect(screen.getByText('No Postpaid accounts yet.')).toBeInTheDocument();
    });
});
