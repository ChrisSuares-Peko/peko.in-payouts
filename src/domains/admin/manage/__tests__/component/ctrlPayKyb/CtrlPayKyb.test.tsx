import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { vi, describe, it, expect, beforeAll, afterAll, beforeEach, Mock } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { delinkCtrlPayAccount } from '../../../api/ctrlPayKyb';
import CtrlPayKyb from '../../../component/ctrlPayKyb/CtrlPayKyb';
import useCtrlPayKyb from '../../../hooks/useCtrlPayKyb';
import { CtrlPayKybRow } from '../../../types/ctrlPayKyb';

vi.mock('../../../hooks/useCtrlPayKyb', () => ({
    default: vi.fn(),
}));

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));

vi.mock('../../../api/ctrlPayKyb', () => ({ delinkCtrlPayAccount: vi.fn() }));

vi.mock('../../../component/ctrlPayKyb/KybOverview', () => ({
    default: ({ summary, loading, activeStatus, onSelectStatus }: any) => (
        <div data-testid="kyb-overview">
            <span data-testid="overview-loading">{String(loading)}</span>
            <span data-testid="overview-active-status">{activeStatus}</span>
            <span data-testid="overview-total">{summary?.total ?? 'none'}</span>
            <button type="button" onClick={() => onSelectStatus('REJECTED')}>
                filter-rejected
            </button>
        </div>
    ),
}));

vi.mock('@components/atomic/GenericTable', () => ({
    default: ({ columns, dataSource, loading, locale }: any) => {
        if (loading) return <div data-testid="table-loading" />;
        if (!dataSource?.length) return <div data-testid="empty-state">{locale?.emptyText}</div>;
        return (
            <div data-testid="generic-table">
                {dataSource.map((row: any) => (
                    <div key={row.corporateId} data-testid={`row-${row.corporateId}`}>
                        {columns.map((col: any) => (
                            <div key={col.key} data-testid={`cell-${col.key}-${row.corporateId}`}>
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

const baseRow: CtrlPayKybRow = {
    corporateId: 67,
    companyName: 'Vanta Logistics',
    contactName: 'Milind Kumar',
    email: 'ops@vanta.example',
    mobileNo: '9820012345',
    accountNumber: '100000063',
    ctrlPayEmail: 'admin@vanta.example',
    connectionStatus: 'CONNECTED',
    applicationStatus: 'DOCUMENT_ANALYSIS_PENDING',
    kybStatus: 'SUBMITTED',
    kybStatusAt: '2026-10-27T06:15:00.000Z',
    submittedAt: '2026-10-27T06:15:00.000Z',
    walletLiveAt: null,
    connectedAt: '2026-10-20T10:00:00.000Z',
};

const refetch = vi.fn();
const dispatch = vi.fn();
const realGetComputedStyle = window.getComputedStyle.bind(window);

beforeAll(() => {
    window.getComputedStyle = ((el: Element) =>
        realGetComputedStyle(el)) as typeof window.getComputedStyle;
});

afterAll(() => {
    window.getComputedStyle = realGetComputedStyle;
});

const stateWith = ({ update = true, isAdmin = false } = {}) => ({
    reducer: {
        auth: { role: 'system_user', id: 7 },
        services: {
            isAdmin,
            services: {
                data: [
                    {
                        serviceCategory: 'Manage',
                        hasAccess: true,
                        services: [
                            {
                                category: 'CTRLPay',
                                hasAccess: true,
                                services: [
                                    {
                                        service: 'CTRLPay KYB',
                                        hasAccess: true,
                                        view: true,
                                        write: false,
                                        update,
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
    },
});

const setState = (state: unknown) => {
    (useAppSelector as unknown as Mock).mockImplementation((selector: never) =>
        (selector as unknown as (value: unknown) => unknown)(state)
    );
};

const mockHook = (overrides: Partial<ReturnType<typeof useCtrlPayKyb>> = {}) => {
    (useCtrlPayKyb as Mock).mockReturnValue({
        isLoading: false,
        tableData: [],
        count: 0,
        summary: null,
        isSummaryLoading: false,
        refetch,
        ...overrides,
    });
};

const renderRow = (row: Partial<CtrlPayKybRow> = {}) => {
    mockHook({ tableData: [{ ...baseRow, ...row }], count: 1 });
    render(<CtrlPayKyb />);
};

describe('CtrlPayKyb', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        setState(stateWith());
        (useAppDispatch as unknown as Mock).mockReturnValue(dispatch);
    });

    it('renders the page header', () => {
        mockHook();
        render(<CtrlPayKyb />);

        expect(screen.getByText('CTRLPay KYB')).toBeInTheDocument();
        expect(
            screen.getByText(/Statuses refresh from CTRLPay every 15 minutes/)
        ).toBeInTheDocument();
    });

    it('names the corporate, its contact and its account number', () => {
        renderRow();

        const cell = screen.getByTestId('cell-companyName-67');
        expect(cell).toHaveTextContent('Vanta Logistics');
        expect(cell).toHaveTextContent('Milind Kumar');
        expect(cell).toHaveTextContent('100000063');
        expect(screen.getByTestId('cell-email-67')).toHaveTextContent('ops@vanta.example');
        expect(screen.getByTestId('cell-email-67')).toHaveTextContent('9820012345');
    });

    it('leads with the contact name, once, when there is no company name', () => {
        renderRow({ companyName: null });
        expect(
            screen.getByTestId('cell-companyName-67').textContent?.match(/Milind Kumar/g)
        ).toHaveLength(1);
    });

    it('shows a placeholder for a corporate with no names at all', () => {
        renderRow({ companyName: null, contactName: null });
        expect(screen.getByTestId('cell-companyName-67')).toHaveTextContent('Unnamed corporate');
    });

    it('shows the KYB status label and the CTRLPay stage in words', () => {
        renderRow();

        expect(screen.getByTestId('cell-kybStatus-67')).toHaveTextContent('Submitted');
        expect(screen.getByTestId('cell-applicationStatus-67')).toHaveTextContent(
            'Document Analysis Pending'
        );
    });

    it('says when CTRLPay has not been checked yet', () => {
        renderRow({
            applicationStatus: null,
            kybStatus: 'IN_PROGRESS',
            submittedAt: null,
            kybStatusAt: null,
        });

        expect(screen.getByTestId('cell-applicationStatus-67')).toHaveTextContent(
            'Not checked yet'
        );
        expect(screen.getByTestId('cell-kybStatus-67')).toHaveTextContent('In progress');
        expect(screen.getByTestId('cell-submittedAt-67')).toHaveTextContent('-');
        expect(screen.getByTestId('cell-kybStatusAt-67')).toHaveTextContent('-');
    });

    it.each([
        ['RECONNECT_REQUIRED', 'Sign-in expired'],
        ['DISCONNECTED', 'Disconnected'],
    ] as const)('flags a %s account whose stage cannot refresh', (connectionStatus, notice) => {
        renderRow({ connectionStatus });
        expect(screen.getByTestId('cell-applicationStatus-67')).toHaveTextContent(notice);
    });

    it('does not flag a connected account', () => {
        renderRow();
        const cell = screen.getByTestId('cell-applicationStatus-67');
        expect(cell).not.toHaveTextContent('Sign-in expired');
        expect(cell).not.toHaveTextContent('Disconnected');
    });

    it('formats the submission and live dates', () => {
        renderRow({ walletLiveAt: '2026-10-28T09:00:00.000Z' });

        expect(screen.getByTestId('cell-submittedAt-67')).toHaveTextContent('October 27, 2026');
        expect(screen.getByTestId('cell-walletLiveAt-67')).toHaveTextContent('October 28, 2026');
    });

    it('shows the no-data message when nothing is filtered', () => {
        mockHook();
        render(<CtrlPayKyb />);

        expect(screen.getByTestId('empty-state')).toHaveTextContent(
            'No corporate has linked CTRLPay yet.'
        );
    });

    it('shows the no-match message once a filter is active', () => {
        mockHook();
        render(<CtrlPayKyb />);

        fireEvent.click(screen.getByText('filter-rejected'));

        expect(screen.getByTestId('empty-state')).toHaveTextContent(
            'No corporates match your filters.'
        );
    });

    it('passes the debounced, trimmed search to the hook and returns to the first page', async () => {
        mockHook();
        render(<CtrlPayKyb />);

        fireEvent.change(
            screen.getByPlaceholderText('Search by company, email, mobile or account number'),
            {
                target: { value: '  vanta  ' },
            }
        );

        await waitFor(
            () =>
                expect(useCtrlPayKyb).toHaveBeenLastCalledWith(
                    expect.objectContaining({ searchText: 'vanta', page: 1 })
                ),
            { timeout: 1000 }
        );
    });

    it('filters by the status tile that was picked', () => {
        mockHook();
        render(<CtrlPayKyb />);

        fireEvent.click(screen.getByText('filter-rejected'));

        expect(useCtrlPayKyb).toHaveBeenLastCalledWith(
            expect.objectContaining({ status: 'REJECTED', page: 1 })
        );
        expect(screen.getByTestId('overview-active-status')).toHaveTextContent('REJECTED');
    });

    it('gives the overview its own loading state', () => {
        mockHook({ isLoading: false, isSummaryLoading: true });
        render(<CtrlPayKyb />);

        expect(screen.getByTestId('overview-loading')).toHaveTextContent('true');
    });

    it('counts the matching corporates once the list has loaded', () => {
        mockHook({ tableData: [baseRow], count: 1 });
        render(<CtrlPayKyb />);
        expect(screen.getByText('1 corporate')).toBeInTheDocument();
    });

    it('paginates only when there is more than one page', () => {
        mockHook({ tableData: [baseRow], count: 1 });
        const { unmount } = render(<CtrlPayKyb />);
        expect(document.querySelector('.ant-pagination')).not.toBeInTheDocument();
        unmount();

        mockHook({ tableData: [baseRow], count: 25 });
        render(<CtrlPayKyb />);
        expect(document.querySelector('.ant-pagination')).toBeInTheDocument();
    });

    describe('delinking a CTRLPay account', () => {
        const openDelink = () => {
            fireEvent.click(screen.getByRole('button', { name: /Delink/ }));
            return screen.getByRole('dialog');
        };

        it('is not offered to a role that cannot update CTRLPay KYB', () => {
            setState(stateWith({ update: false }));
            renderRow();

            expect(screen.queryByRole('button', { name: /Delink/ })).not.toBeInTheDocument();
            expect(screen.queryByTestId('cell-action-67')).not.toBeInTheDocument();
        });

        it('is offered to a system admin even without the CTRLPay KYB grant', () => {
            setState(stateWith({ update: false, isAdmin: true }));
            renderRow();

            expect(screen.getByRole('button', { name: /Delink/ })).toBeInTheDocument();
        });

        it('is offered when the sign-in has expired, so the account can be freed', () => {
            renderRow({ connectionStatus: 'RECONNECT_REQUIRED' });

            expect(screen.getByRole('button', { name: /Delink/ })).toBeInTheDocument();
        });

        it.each(['IN_PROGRESS', 'SUBMITTED', 'REJECTED', 'BLOCKED'] as const)(
            'is offered while the account is still in onboarding, KYB status %s',
            kybStatus => {
                renderRow({ kybStatus });

                expect(screen.getByRole('button', { name: /Delink/ })).toBeEnabled();
            }
        );

        const pastOnboarding: [string, Partial<CtrlPayKybRow>][] = [
            ['its KYB is approved', { kybStatus: 'APPROVED' }],
            [
                'its wallet has gone live',
                { kybStatus: 'BLOCKED', walletLiveAt: '2026-11-02T09:00:00.000Z' },
            ],
        ];

        it.each(pastOnboarding)('is closed once %s, and says why', async (_, stage) => {
            renderRow(stage);

            const button = screen.getByRole('button', { name: /Delink/ });
            expect(button).toBeDisabled();
            fireEvent.click(button);
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

            fireEvent.mouseEnter(button.parentElement as HTMLElement);
            expect(
                await screen.findByText(
                    'This CTRLPay account has passed KYB approval, so it can no longer be delinked.'
                )
            ).toBeInTheDocument();
        });

        it('is not offered on an account that is already disconnected', () => {
            renderRow({ connectionStatus: 'DISCONNECTED' });

            expect(screen.queryByRole('button', { name: /Delink/ })).not.toBeInTheDocument();
            expect(screen.getByTestId('cell-action-67')).toHaveTextContent('-');
        });

        it('asks first, then delinks and refreshes the list in place', async () => {
            (delinkCtrlPayAccount as Mock).mockResolvedValue(true);
            renderRow();

            const dialog = openDelink();
            expect(dialog).toHaveTextContent('Delink CTRLPay account?');
            expect(dialog).toHaveTextContent(
                'This removes the link between Vanta Logistics and the CTRLPay account admin@vanta.example.'
            );
            expect(dialog).toHaveTextContent('The CTRLPay account and wallet stay as they are.');
            expect(delinkCtrlPayAccount).not.toHaveBeenCalled();

            fireEvent.click(within(dialog).getByRole('button', { name: 'Delink' }));

            await waitFor(() => expect(refetch).toHaveBeenCalledTimes(1));
            expect(delinkCtrlPayAccount).toHaveBeenCalledTimes(1);
            expect(delinkCtrlPayAccount).toHaveBeenCalledWith('system_user', 7, 67);
            expect(dispatch).toHaveBeenCalledWith(
                showToast({ variant: 'success', description: 'CTRLPay account delinked' })
            );
        });

        it('names the corporate by its contact when it has no company name', () => {
            renderRow({ companyName: null, ctrlPayEmail: null });

            expect(openDelink()).toHaveTextContent(
                'This removes the link between Milind Kumar and the CTRLPay account. The corporate'
            );
        });

        it('does nothing when the admin backs out', () => {
            renderRow();

            fireEvent.click(within(openDelink()).getByRole('button', { name: 'No' }));

            expect(delinkCtrlPayAccount).not.toHaveBeenCalled();
            expect(refetch).not.toHaveBeenCalled();
        });

        it('refreshes without a success message when the delink is refused', async () => {
            (delinkCtrlPayAccount as Mock).mockResolvedValue(false);
            renderRow();

            fireEvent.click(within(openDelink()).getByRole('button', { name: 'Delink' }));

            await waitFor(() => expect(refetch).toHaveBeenCalledTimes(1));
            expect(dispatch).not.toHaveBeenCalled();
        });
    });
});
