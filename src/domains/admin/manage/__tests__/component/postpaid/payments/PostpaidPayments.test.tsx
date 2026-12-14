import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { getAccounts } from '../../../../api/postpaid/accounts';
import PostpaidPayments from '../../../../component/postpaid/payments/PostpaidPayments';
import usePaymentActions from '../../../../hooks/postpaid/usePaymentActions';
import usePaymentDetail from '../../../../hooks/postpaid/usePaymentDetail';
import usePostpaidPayments from '../../../../hooks/postpaid/usePostpaidPayments';
import { PostpaidPaymentDetail, PostpaidPaymentRow } from '../../../../types/postpaid/payments';

vi.mock('../../../../hooks/postpaid/usePostpaidPayments', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/usePaymentActions', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/usePaymentDetail', () => ({ default: vi.fn() }));
vi.mock('../../../../api/postpaid/accounts', () => ({ getAccounts: vi.fn() }));
vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9, username: 'postpaid' } } }),
    useAppDispatch: () => vi.fn(),
}));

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

const bill = {
    id: '9',
    billMonth: '2026-10',
    totalAmount: '12350.00',
    paidAmount: '0.00',
    amountDue: '12350.00',
    dueDate: '2026-11-05',
    status: 'overdue' as const,
    daysLate: null,
};

const row = (over: Partial<PostpaidPaymentRow> = {}): PostpaidPaymentRow => ({
    id: '31',
    billId: '9',
    billMonth: '2026-10',
    amount: '12350.00',
    method: 'bankTransfer',
    status: 'initiated',
    reference: 'HDFCR52026112812345',
    attemptNo: 1,
    failureReason: null,
    note: 'Paid from our HDFC current account.',
    hasProof: true,
    paidBy: '100001264',
    createdAt: '2026-11-28T12:10:00.000Z',
    updatedAt: '2026-11-28T12:10:00.000Z',
    receivedAmount: null,
    valueDate: null,
    allocation: null,
    slaDueAt: null,
    overSla: false,
    creditAccountId: '7',
    corporateId: '42',
    corporate: { id: '42', name: 'Orbit Travels Pvt Ltd', email: 'a@orbit.in' },
    corporateName: 'Orbit Travels Pvt Ltd',
    bill,
    ...over,
});

const detail = (over: Partial<PostpaidPaymentDetail> = {}): PostpaidPaymentDetail => ({
    ...row(),
    account: {
        id: '7',
        status: 'frozen',
        creditLimit: '50000.00',
        usedAmount: '12350.00',
        frozenReason: 'overdue',
        overdueBills: 1,
    },
    ...over,
});

const counts = { toVerify: 2, verified: 31, rejected: 2, autopay: 46, all: 81 };

const actions = {
    verify: vi.fn(),
    record: vi.fn(),
    reject: vi.fn(),
    reverse: vi.fn(),
    openProof: vi.fn(),
    isBusy: false,
    openingId: null,
};

const givenRows = (tableData: PostpaidPaymentRow[]) =>
    (usePostpaidPayments as unknown as Mock).mockReturnValue({
        isLoading: false,
        tableData,
        count: tableData.length,
        counts,
        refetch: vi.fn(),
    });

const renderPage = (path = '/') =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <PostpaidPayments />
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    actions.verify.mockResolvedValue(true);
    actions.record.mockResolvedValue(true);
    actions.reject.mockResolvedValue(true);
    actions.reverse.mockResolvedValue(true);
    (usePaymentActions as unknown as Mock).mockReturnValue(actions);
    (usePaymentDetail as unknown as Mock).mockImplementation((paymentId: string | null) => ({
        detail: paymentId ? detail() : null,
        proof: paymentId ? { url: 'blob:proof', mime: 'application/pdf', extension: 'pdf' } : null,
        isLoading: false,
    }));
    givenRows([row()]);
});

describe('PostpaidPayments', () => {
    it('names a corporate with no company name by its Peko account number', () => {
        givenRows([
            row({
                corporate: { id: '42', name: null, email: null, username: '100001264' },
                corporateName: null,
            }),
        ]);
        renderPage();

        expect(screen.getByText('100001264')).toBeInTheDocument();
        expect(screen.queryByText('Corporate #42')).not.toBeInTheDocument();
    });

    it('lists the bank transfers to verify with their bill, amount note and reference', () => {
        renderPage();

        expect((usePostpaidPayments as unknown as Mock).mock.calls[0][0]).toEqual({
            status: 'initiated',
            method: 'bankTransfer',
            searchText: '',
            page: 1,
            itemsPerPage: 10,
        });
        expect(screen.getByText('Orbit Travels Pvt Ltd')).toBeInTheDocument();
        expect(screen.queryByText('Autopay charges')).not.toBeInTheDocument();
        expect(screen.getByText('Oct 2026 bill')).toBeInTheDocument();
        expect(screen.getByText('Overdue')).toBeInTheDocument();
        expect(screen.getByText('Due ₹ 12,350.00')).toBeInTheDocument();
        expect(screen.getByText('₹ 12,350.00')).toBeInTheDocument();
        expect(screen.getByText('Pays the bill in full')).toBeInTheDocument();
        expect(screen.getByText('HDFCR52026112812345')).toBeInTheDocument();
        expect(screen.getByText('28 Nov 2026, 05:40 PM')).toBeInTheDocument();
        expect(screen.getByText('81')).toBeInTheDocument();
    });

    it('opens on the tab named in the address and the transfer it points at', async () => {
        renderPage('/system-user/postpaid/payments?tab=verified&open=31');

        expect((usePostpaidPayments as unknown as Mock).mock.calls[0][0]).toEqual(
            expect.objectContaining({ status: 'success', method: 'bankTransfer' })
        );
        expect(await screen.findByText('Verify bank transfer')).toBeInTheDocument();
        expect(usePaymentDetail).toHaveBeenLastCalledWith('31');
    });

    it('switches the tabs and searches by company or UTR', () => {
        renderPage();

        fireEvent.click(screen.getByText('Rejected'));
        expect(usePostpaidPayments).toHaveBeenLastCalledWith(
            expect.objectContaining({ status: 'failed', method: 'bankTransfer', page: 1 })
        );

        const input = screen.getByPlaceholderText('Search by company or UTR');
        fireEvent.change(input, { target: { value: ' HDFC ' } });
        fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', keyCode: 13 });
        expect(usePostpaidPayments).toHaveBeenLastCalledWith(
            expect.objectContaining({ searchText: 'HDFC' })
        );
    });

    it('opens the proof from the row', () => {
        renderPage();

        fireEvent.click(within(screen.getByTestId('cell-proof-31')).getByText('Proof'));

        expect(actions.openProof).toHaveBeenCalledWith(expect.objectContaining({ id: '31' }));
    });

    it('verifies from the window with what the bank received and the value date', async () => {
        renderPage();

        fireEvent.click(within(screen.getByTestId('cell-action-31')).getByText('Verify'));

        expect(await screen.findByText('Verify bank transfer')).toBeInTheDocument();
        expect(usePaymentDetail).toHaveBeenLastCalledWith('31');
        expect(screen.getByText('transfer-HDFCR52026112812345.pdf')).toBeInTheDocument();
        expect(screen.getByText('Paid from our HDFC current account.')).toBeInTheDocument();
        expect(screen.getByText('Pays October 2026 bill')).toBeInTheDocument();
        expect(screen.getByText('05 Nov 2026')).toBeInTheDocument();
        expect(screen.getByText('Pays the October bill in full')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Verifying marks the bill paid and unpauses Postpaid for Orbit Travels Pvt Ltd, because no other bill is overdue.'
            )
        ).toBeInTheDocument();

        expect(screen.getByText('What the bank credited')).toBeInTheDocument();
        const received = screen.getByDisplayValue('12350.00');
        fireEvent.change(received, { target: { value: '12000' } });
        expect(screen.getByText('₹ 350.00 less than submitted')).toBeInTheDocument();
        expect(screen.getByText('₹ 350.00 stays due after this transfer.')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Verify payment'));

        await waitFor(() =>
            expect(actions.verify).toHaveBeenCalledWith('31', {
                receivedAmount: 12000,
                valueDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
                remarks: '',
            })
        );
    });

    it('names the second approval above the ops limit and shows a request already waiting', async () => {
        (usePaymentDetail as unknown as Mock).mockReturnValue({
            detail: detail({ approvalLimit: '10000.00' }),
            proof: null,
            isLoading: false,
        });
        const { unmount } = renderPage();
        fireEvent.click(within(screen.getByTestId('cell-action-31')).getByText('Verify'));
        expect(await screen.findByText('Send for second approval')).toBeInTheDocument();
        expect(
            screen.getByText('Amounts above ₹ 10,000.00 need a second admin.')
        ).toBeInTheDocument();
        unmount();

        (usePaymentDetail as unknown as Mock).mockReturnValue({
            detail: detail({ pendingApprovalId: '77', pendingApprovalType: 'paymentVerification' }),
            proof: null,
            isLoading: false,
        });
        givenRows([row({ pendingApprovalId: '77', pendingApprovalType: 'paymentVerification' })]);
        renderPage();
        expect(screen.getByText('Second admin')).toBeInTheDocument();
        fireEvent.click(within(screen.getByTestId('cell-action-31')).getByText('Open'));
        expect(await screen.findByText('Waiting for a second admin to verify')).toBeInTheDocument();
        expect(screen.queryByText('Verify payment')).not.toBeInTheDocument();
        expect(screen.queryByText('Reject')).not.toBeInTheDocument();
    });

    it('records a bank credit nobody submitted and reverses a verified payment', async () => {
        (getAccounts as unknown as Mock).mockResolvedValue({
            data: [{ corporateId: '42', corporate: { name: 'Orbit Travels Pvt Ltd' } }],
        });
        givenRows([row({ status: 'success', overSla: false })]);
        renderPage();

        fireEvent.click(screen.getByText('Record a bank credit'));
        expect(await screen.findByText('Record and verify')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Record and verify'));
        expect(
            await screen.findByText('Pick the corporate the credit belongs to.')
        ).toBeInTheDocument();
        expect(actions.record).not.toHaveBeenCalled();
        fireEvent.click(screen.getByText('Cancel'));

        fireEvent.click(within(screen.getByTestId('cell-action-31')).getByText('Reverse'));
        fireEvent.change(await screen.findByPlaceholderText('Why this payment is reversed'), {
            target: { value: 'Credit belonged to another corporate' },
        });
        fireEvent.click(screen.getByText('Send for approval'));
        await waitFor(() =>
            expect(actions.reverse).toHaveBeenCalledWith(
                '31',
                'Credit belonged to another corporate'
            )
        );
    });

    it('tags transfers past the SLA', () => {
        givenRows([row({ overSla: true })]);
        renderPage();

        expect(screen.getByText('Over SLA')).toBeInTheDocument();
    });

    it('rejects from the window with a reason', async () => {
        renderPage();

        fireEvent.click(within(screen.getByTestId('cell-action-31')).getByText('Verify'));
        await screen.findByText('Verify bank transfer');
        fireEvent.click(screen.getByText('Reject'));

        fireEvent.change(
            await screen.findByPlaceholderText('Why this transfer could not be matched'),
            { target: { value: 'No credit found' } }
        );
        fireEvent.click(screen.getByText('Reject payment'));

        await waitFor(() => expect(actions.reject).toHaveBeenCalledWith('31', 'No credit found'));
    });

    it('explains a part payment without the unpause sentence', async () => {
        (usePaymentDetail as unknown as Mock).mockReturnValue({
            detail: detail({ amount: '2000.00', account: null }),
            proof: null,
            isLoading: false,
        });
        renderPage();

        fireEvent.click(within(screen.getByTestId('cell-action-31')).getByText('Verify'));

        expect(await screen.findByText('Part payment of the October bill')).toBeInTheDocument();
        expect(screen.getByText('₹ 10,350.00 stays due after this transfer.')).toBeInTheDocument();
        expect(screen.getByText('The proof file could not be opened.')).toBeInTheDocument();
    });

    it('shows decided and autopay rows without a verify button, and the empty state', () => {
        givenRows([
            row({ status: 'success' }),
            row({
                id: '32',
                method: 'autopay',
                reference: 'PPP-32',
                hasProof: false,
                status: 'failed',
                failureReason: 'Insufficient funds',
                bill: null,
            }),
        ]);
        const { unmount } = renderPage();

        expect(screen.queryByText('Verify')).not.toBeInTheDocument();
        expect(screen.getByText('Reverse')).toBeInTheDocument();
        expect(
            within(screen.getByTestId('cell-reference-31')).getByText('Verified')
        ).toBeInTheDocument();
        expect(screen.getByText('Charge failed')).toBeInTheDocument();
        expect(screen.getByText('Insufficient funds')).toBeInTheDocument();
        expect(screen.getAllByText('Unbilled').length).toBe(2);
        expect(screen.getByText('Paid early, before the bill was issued')).toBeInTheDocument();
        unmount();

        givenRows([]);
        renderPage();
        expect(
            screen.getByText('No bank transfers are waiting to be verified.')
        ).toBeInTheDocument();
    });
});
