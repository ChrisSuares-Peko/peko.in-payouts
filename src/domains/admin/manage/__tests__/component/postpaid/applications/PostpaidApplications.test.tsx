import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import PostpaidApplications from '../../../../component/postpaid/applications/PostpaidApplications';
import useApplicationReview from '../../../../hooks/postpaid/useApplicationReview';
import usePostpaidApplications from '../../../../hooks/postpaid/usePostpaidApplications';
import { PostpaidApplicationRow } from '../../../../types/postpaid/applications';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => mockNavigate,
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 1, username: 'postpaid1' } } }),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../../hooks/postpaid/usePostpaidApplications', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useApplicationReview', () => ({ default: vi.fn() }));

vi.mock('@components/atomic/GenericTable', () => ({
    default: ({ columns, dataSource, loading, locale, onRow }: any) => {
        if (loading) return <div data-testid="table-loading" />;
        if (!dataSource?.length) return <div data-testid="empty-state">{locale?.emptyText}</div>;
        return (
            <div data-testid="generic-table">
                {dataSource.map((row: any) => (
                    <div key={row.id} data-testid={`row-${row.id}`} {...onRow?.(row)}>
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

const row = (over: Partial<PostpaidApplicationRow> = {}): PostpaidApplicationRow => ({
    id: '5',
    reference: 'PPA-5',
    corporateId: '42',
    corporate: {
        id: '42',
        name: 'Acme Pvt Ltd',
        contactPersonName: 'Ananya',
        email: 'a@acme.in',
        mobileNo: null,
    },
    status: 'infoRequested',
    stage: 'review',
    formVersion: 2,
    openRequests: 1,
    submittedAt: '2026-11-24T05:50:00.000Z',
    reviewedBy: 'postpaid',
    decidedAt: null,
    updatedAt: '2026-11-24T06:00:00.000Z',
    latestAssessment: {
        id: '21',
        score: 78,
        tier: 'Growth',
        suggestedLimit: '90000.00',
        decision: 'autoApproved',
        appliedRules: [],
        ruleEngineId: '7',
        ruleEngineVersion: 3,
        createdBy: null,
        createdAt: '2026-11-24T05:50:00.000Z',
    },
    documents: { required: 7, verified: 6, toCheck: 0, rejected: 0 },
    pendingApprovalId: null,
    waitingSince: '2026-11-27T05:50:00.000Z',
    ...over,
});

const rows = [
    row(),
    row({
        id: '6',
        reference: 'PPA-6',
        corporateId: '43',
        corporate: null,
        status: 'submitted',
        stage: 'submitted',
        openRequests: 0,
        reviewedBy: null,
        latestAssessment: null,
        documents: { required: 7, verified: 0, toCheck: 7, rejected: 0 },
        waitingSince: '2026-11-29T07:00:00.000Z',
    }),
    row({
        id: '7',
        reference: 'PPA-7',
        status: 'inReview',
        openRequests: 0,
        reviewedBy: 'postpaid1',
    }),
];

const counts = { open: 6, approved: 12, rejected: 3, draft: 4, all: 25 };

const review = { startReview: vi.fn(), isBusy: false };

const renderPage = (path = '/') =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <PostpaidApplications />
        </MemoryRouter>
    );

const givenRows = (tableData: PostpaidApplicationRow[], count = tableData.length) =>
    (usePostpaidApplications as unknown as Mock).mockReturnValue({
        isLoading: false,
        tableData,
        count,
        counts,
        refetch: vi.fn(),
    });

beforeEach(() => {
    vi.clearAllMocks();
    review.startReview.mockResolvedValue(true);
    (useApplicationReview as unknown as Mock).mockReturnValue(review);
    givenRows(rows);
});

describe('PostpaidApplications', () => {
    it('names a corporate with no company name by its Peko account number', () => {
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
        expect(screen.getByText('PPA-5')).toBeInTheDocument();
        expect(screen.queryByText('PPA-5 · 100001264')).not.toBeInTheDocument();
        expect(screen.queryByText('Corporate #42')).not.toBeInTheDocument();
    });

    it('lists the open queue oldest first with score, limit, documents, waiting and reviewer', () => {
        renderPage();

        expect(usePostpaidApplications).toHaveBeenCalledWith({
            status: 'open',
            searchText: '',
            sort: 'oldest',
            page: 1,
            itemsPerPage: 10,
        });
        expect(screen.getAllByText('Acme Pvt Ltd').length).toBe(2);
        expect(screen.getByText('PPA-5 · a@acme.in')).toBeInTheDocument();
        expect(screen.getByText('Corporate #43')).toBeInTheDocument();
        expect(screen.getByText('Waiting on corporate')).toBeInTheDocument();
        expect(screen.getByText('New')).toBeInTheDocument();
        expect(screen.getAllByText('78').length).toBe(2);
        expect(screen.getAllByText('₹ 90,000.00').length).toBe(2);
        expect(screen.getAllByText('Within your limit').length).toBe(2);
        expect(screen.getByText('6 of 7 verified · 1 requested')).toBeInTheDocument();
        expect(screen.getByText('0 of 7 verified')).toBeInTheDocument();
        expect(screen.getByText('asked 27 Nov 2026')).toBeInTheDocument();
        expect(screen.getByText('since 29 Nov 2026')).toBeInTheDocument();
        expect(screen.getByText('postpaid')).toBeInTheDocument();
        expect(screen.getByText('Not started')).toBeInTheDocument();
        expect(screen.getByText('You')).toBeInTheDocument();
    });

    it('opens on the tab and open status named in the address', () => {
        const { unmount } = renderPage('/system-user/postpaid/applications?tab=rejected');
        expect(usePostpaidApplications).toHaveBeenCalledWith(
            expect.objectContaining({ status: 'rejected', page: 1 })
        );
        unmount();

        renderPage('/system-user/postpaid/applications?status=submitted');
        expect(usePostpaidApplications).toHaveBeenLastCalledWith(
            expect.objectContaining({ status: 'submitted' })
        );
        expect(screen.getAllByLabelText('Filter by status').length).toBeGreaterThan(0);
    });

    it('shows the tab counts and switches the status filter with the tab', () => {
        renderPage();

        expect(screen.getByText('25')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Not approved'));

        expect(usePostpaidApplications).toHaveBeenLastCalledWith(
            expect.objectContaining({ status: 'rejected', page: 1 })
        );
        expect(screen.queryByLabelText('Filter by status')).not.toBeInTheDocument();
    });

    it('starts the review of a new application and opens it', async () => {
        renderPage();

        fireEvent.click(screen.getByText('Start review'));

        await waitFor(() => expect(review.startReview).toHaveBeenCalledWith('6'));
        expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/applications/6');
    });

    it('continues the admin’s own review and opens the others', () => {
        renderPage();

        fireEvent.click(screen.getByText('Continue'));
        expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/applications/7');

        fireEvent.click(screen.getAllByText('Open').find(el => el.closest('button')) as Element);
        expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/applications/5');

        fireEvent.click(screen.getByTestId('row-6'));
        expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/applications/6');
    });

    it('searches by company or reference on enter and resets to the first page', () => {
        renderPage();
        const input = screen.getByPlaceholderText('Search by company or reference');

        fireEvent.change(input, { target: { value: ' PPA-5 ' } });
        fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', keyCode: 13 });

        expect(usePostpaidApplications).toHaveBeenLastCalledWith({
            status: 'open',
            searchText: 'PPA-5',
            sort: 'oldest',
            page: 1,
            itemsPerPage: 10,
        });
    });

    it('shows the empty state and the footer note', () => {
        givenRows([]);
        renderPage();

        expect(screen.getByText('No applications match these filters.')).toBeInTheDocument();
        expect(
            screen.getByText(/Score and limit come from the automatic assessment/)
        ).toBeInTheDocument();
    });
});
