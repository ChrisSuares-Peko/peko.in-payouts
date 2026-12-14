import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import PostpaidApprovals from '../../../../component/postpaid/approvals/PostpaidApprovals';
import useApprovalDecision from '../../../../hooks/postpaid/useApprovalDecision';
import usePostpaidApprovals from '../../../../hooks/postpaid/usePostpaidApprovals';
import usePostpaidSettings from '../../../../hooks/postpaid/usePostpaidSettings';
import { PostpaidApprovalRow } from '../../../../types/postpaid/approvals';
import { PostpaidSettings } from '../../../../types/postpaid/settings';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('../../../../hooks/postpaid/usePostpaidApprovals', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useApprovalDecision', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/usePostpaidSettings', () => ({ default: vi.fn() }));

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

const refetch = vi.fn();
const decide = vi.fn();
const cancel = vi.fn();

const settings: PostpaidSettings = {
    id: '1',
    tenantId: 'peko',
    paymentDays: 20,
    graceDays: 3,
    retryDays: [1, 3],
    eligibleServices: ['gift-card'],
    approvalLimit: '100000.00',
    lateFee: null,
    paymentMethods: ['autopay', 'bankTransfer'],
    bankAccount: null,
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
};

const settingsPayload = {
    tenantId: 'peko',
    values: {
        paymentDays: 20,
        graceDays: 7,
        retryDays: [1, 3],
        eligibleServices: ['gift-card'],
        approvalLimit: 100000,
        lateFee: null,
        paymentMethods: ['autopay', 'bankTransfer'],
    },
};

const othersRow: PostpaidApprovalRow = {
    id: '3',
    type: 'settings',
    referenceId: '0',
    payload: settingsPayload,
    amount: null,
    level: 1,
    status: 'pending',
    requestedBy: 'postpaid2',
    approvedBy: null,
    comments: null,
    decidedAt: null,
    createdAt: '2026-11-20T00:00:00.000Z',
};

const ownRow: PostpaidApprovalRow = { ...othersRow, id: '5', requestedBy: 'postpaid' };

const decidedRow: PostpaidApprovalRow = {
    ...othersRow,
    id: '2',
    status: 'approved',
    approvedBy: 'postpaid7',
    comments: 'Looks right',
    decidedAt: '2026-11-21T00:00:00.000Z',
};

const limitRow: PostpaidApprovalRow = {
    ...othersRow,
    id: '6',
    type: 'limitChange',
    referenceId: '7',
    payload: {
        creditAccountId: 7,
        corporateId: 42,
        fromLimit: '250000.00',
        toLimit: '300000.00',
        remarks: 'Growing',
    },
};

const counts = { waitingForMe: 2, mine: 1, decided: 18, all: 21 };

const setList = (rows: PostpaidApprovalRow[]) => {
    (usePostpaidApprovals as unknown as Mock).mockReturnValue({
        isLoading: false,
        tableData: rows,
        count: rows.length,
        counts,
        refetch,
    });
};

const renderPage = (path = '/') =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <PostpaidApprovals />
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9, username: 'postpaid' } } })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(vi.fn());
    (useApprovalDecision as unknown as Mock).mockReturnValue({ decide, cancel, isDeciding: false });
    (usePostpaidSettings as unknown as Mock).mockReturnValue({
        settings,
        pendingApprovalId: null,
        isLoading: false,
        loadFailed: false,
        refetch: vi.fn(),
    });
    decide.mockResolvedValue(true);
    cancel.mockResolvedValue(true);
    setList([othersRow, ownRow, decidedRow, limitRow]);
});

describe('PostpaidApprovals', () => {
    it('opens on the changes waiting for the admin, with counts on every tab', () => {
        renderPage();

        expect(usePostpaidApprovals).toHaveBeenCalledWith({
            status: 'pending',
            mine: false,
            type: '',
            page: 1,
            itemsPerPage: 10,
        });
        expect(screen.getByText('Waiting for you')).toBeInTheDocument();
        expect(screen.getByText('21')).toBeInTheDocument();
    });

    it('opens on the tab named in the address and opens the change it points at', async () => {
        renderPage('/system-user/postpaid/approvals?tab=decided&open=3');

        expect(usePostpaidApprovals).toHaveBeenCalledWith(
            expect.objectContaining({ status: 'decided', mine: undefined })
        );
        expect(await screen.findByText('Settings #3')).toBeInTheDocument();
    });

    it('switches the filters with the tabs', () => {
        renderPage();

        fireEvent.click(screen.getByText('Your requests'));
        expect(usePostpaidApprovals).toHaveBeenLastCalledWith(
            expect.objectContaining({ status: 'pending', mine: true })
        );

        fireEvent.click(screen.getByText('Decided'));
        expect(usePostpaidApprovals).toHaveBeenLastCalledWith(
            expect.objectContaining({ status: 'decided', mine: undefined })
        );
    });

    it('lists each change with its type, summary as now → after, requester and waiting time', () => {
        renderPage();

        expect(screen.getAllByText('Settings · Change #3').length).toBe(1);
        expect(screen.getAllByText('Grace days 3 → 7').length).toBe(3);
        expect(screen.getByText('Limit change · Account #7')).toBeInTheDocument();
        expect(screen.getByText('Account #7 · ₹ 2,50,000.00 → ₹ 3,00,000.00')).toBeInTheDocument();
        expect(screen.getAllByText('postpaid2')).toHaveLength(3);
        expect(screen.getByText('You')).toBeInTheDocument();
        expect(screen.getAllByText('20 Nov 2026, 05:30 AM').length).toBe(4);
        expect(screen.getAllByText('Waiting').length).toBe(3);
        expect(screen.getByText('Approved')).toBeInTheDocument();
    });

    it('offers Review only on other admins’ pending changes', () => {
        renderPage();

        expect(screen.getAllByText('Review')).toHaveLength(2);
        expect(screen.getAllByText('View')).toHaveLength(2);
    });

    it('shows the changed settings, what changes, and approves with a comment', async () => {
        renderPage();

        fireEvent.click(screen.getAllByText('Review')[0]);
        expect(await screen.findByText('Settings #3')).toBeInTheDocument();
        expect(screen.getByText('sent this on 20 Nov 2026, 05:30 AM.')).toBeInTheDocument();
        expect(screen.getByText('Grace days')).toBeInTheDocument();
        expect(screen.getByText('3 days')).toBeInTheDocument();
        expect(screen.getByText('7 days')).toBeInTheDocument();
        expect(screen.getByText('Changed')).toBeInTheDocument();
        expect(screen.getByText(/6 settings stay the same: 20 days to pay/)).toBeInTheDocument();
        expect(
            screen.getByText(
                'Applies to every Postpaid account from the next run. A bill becomes overdue, and Postpaid pauses, 7 days after its due date instead of 3.'
            )
        ).toBeInTheDocument();

        fireEvent.change(
            screen.getByPlaceholderText('Optional. postpaid2 sees it with your decision.'),
            { target: { value: 'Fine by me' } }
        );
        fireEvent.click(screen.getByText('Approve and apply'));

        await waitFor(() => expect(decide).toHaveBeenCalledWith('3', 'approve', 'Fine by me'));
    });

    it('shows the limit change as now, after and difference', async () => {
        renderPage();

        fireEvent.click(screen.getAllByText('Review')[1]);

        expect(await screen.findByText('Limit change #6')).toBeInTheDocument();
        expect(screen.getByText('₹ 3,00,000.00')).toBeInTheDocument();
        expect(screen.getByText('+ ₹ 50,000.00 (20% more)')).toBeInTheDocument();
        expect(screen.getByText('Growing')).toBeInTheDocument();
        expect(
            screen.getByText('The account can spend up to ₹ 3,00,000.00 as soon as you approve.')
        ).toBeInTheDocument();
    });

    it('lets the requester cancel an own request instead of deciding it', async () => {
        setList([ownRow]);
        renderPage();

        fireEvent.click(screen.getByText('View'));

        expect(
            await screen.findByText('Waiting for another admin. You can’t decide your own change.')
        ).toBeInTheDocument();
        expect(screen.queryByText('Approve and apply')).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('Cancel request'));

        await waitFor(() => expect(cancel).toHaveBeenCalledWith('5'));
    });

    it('shows who decided a change and their comment', async () => {
        setList([decidedRow]);
        renderPage();

        fireEvent.click(screen.getByText('View'));

        expect(await screen.findByText('Approved by')).toBeInTheDocument();
        expect(screen.getByText('postpaid7')).toBeInTheDocument();
        expect(screen.getByText('Looks right')).toBeInTheDocument();
        expect(screen.getByText('Close')).toBeInTheDocument();
    });

    it('explains an empty queue per tab', () => {
        setList([]);
        renderPage();

        expect(screen.getByText('Nothing is waiting for you.')).toBeInTheDocument();
    });
});
