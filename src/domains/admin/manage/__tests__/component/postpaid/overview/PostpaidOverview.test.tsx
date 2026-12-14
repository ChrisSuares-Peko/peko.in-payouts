import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { approvalsLine } from '../../../../component/postpaid/overview/overviewText';
import PostpaidOverview from '../../../../component/postpaid/overview/PostpaidOverview';
import {
    PostpaidOverviewContext,
    PostpaidOverviewState,
} from '../../../../hooks/postpaid/usePostpaidOverview';
import { PostpaidOverview as Overview } from '../../../../types/postpaid/overview';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 4, username: 'postpaid2' } } }),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('@components/atomic/GenericTable', () => ({
    default: ({ columns, dataSource, loading, locale, rowKey }: any) => {
        if (loading) return <div data-testid="table-loading" />;
        if (!dataSource?.length) return <div data-testid="empty-state">{locale?.emptyText}</div>;
        return (
            <div data-testid="generic-table">
                {dataSource.map((row: any) => (
                    <div key={rowKey(row)} data-testid={`row-${rowKey(row)}`}>
                        {columns.map((col: any) => (
                            <div key={col.key} data-testid={`cell-${col.key}-${rowKey(row)}`}>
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

const overview: Overview = {
    counts: {
        applications: {
            submitted: 2,
            inReview: 2,
            waitingForApproval: 1,
            infoRequested: 1,
            approved: 10,
            rejected: 2,
            draft: 4,
            needingMe: 4,
        },
        approvalsWaitingForMe: 2,
        approvalsMine: 1,
        approvalsByType: {
            application: 1,
            limitChange: 0,
            ruleEngine: 0,
            onboardingForm: 0,
            settings: 1,
            paymentVerification: 0,
            paymentReversal: 0,
        },
        paymentsToVerify: 2,
        paymentsToVerifyAmount: '20770.50',
        verification: { pending: 2, overSla: 1, oldestHours: 30 },
        accounts: {
            all: 18,
            active: 16,
            frozen: 2,
            suspended: 0,
            closed: 0,
            frozenOverdue: 1,
            frozenManual: 1,
        },
    },
    portfolio: {
        totalLimit: '1485000.00',
        used: '392640.50',
        onHold: '1200.00',
        billRun: {
            dueToday: 3,
            nextSevenDays: 1,
            bankTransferAccounts: 9,
        },
    },
    setup: {
        settings: {
            paymentDays: 20,
            graceDays: 3,
            approvalLimit: '100000.00',
            lateFee: '500.00',
            bankAccount: {
                accountName: 'Peko Platforms Private Limited',
                accountNumber: '50200012345678',
                ifsc: 'HDFC0001234',
                bankName: 'HDFC Bank',
                branch: '',
            },
        },
        activeForm: { id: '6', name: 'Default (25-06)', version: 2 },
        defaultEngine: { id: '3', name: 'Default', version: 1, hasDraft: true },
        pendingChanges: [
            {
                id: '14',
                type: 'settings',
                referenceId: '1',
                requestedBy: 'postpaid',
                requestedByName: 'Anil Kumar',
                createdAt: '2026-11-30T09:00:00.000Z',
            },
        ],
    },
    nextUp: [
        {
            kind: 'application',
            id: '70',
            reference: 'PPA-70',
            status: 'inReview',
            title: 'In review · score 78 · ₹ 90,000.00, within your limit',
            subject: 'Sharma Logistics Pvt Ltd',
            since: '2026-11-28T10:00:00.000Z',
        },
        {
            kind: 'payment',
            id: '31',
            status: 'initiated',
            title: '₹ 12,350.00 for the overdue October bill',
            subject: 'Orbit Travels Pvt Ltd',
            since: '2026-11-28T11:00:00.000Z',
        },
        {
            kind: 'approval',
            id: '14',
            type: 'settings',
            status: 'pending',
            title: 'Settings change',
            subject: 'Requested by Anil Kumar',
            requestedBy: 'postpaid',
            requestedByName: 'Anil Kumar',
            since: '2026-11-29T10:00:00.000Z',
        },
        {
            kind: 'approval',
            id: '15',
            type: 'application',
            status: 'pending',
            title: 'New account limit ₹ 1,50,000.00, above the approval limit',
            subject: 'Nimbus Tech Solutions Pvt Ltd',
            requestedBy: 'postpaid2',
            requestedByName: 'You',
            since: '2026-11-30T06:00:00.000Z',
        },
        {
            kind: 'application',
            id: '71',
            reference: 'PPA-71',
            status: 'submitted',
            title: 'New · not assessed yet',
            subject: 'Nimbus Tech Solutions Pvt Ltd',
            since: '2026-11-30T12:00:00.000Z',
        },
    ],
};

const refetch = vi.fn();

const contextOf = (over: Partial<PostpaidOverviewState> = {}): PostpaidOverviewState => ({
    overview,
    isLoading: false,
    loadFailed: false,
    refetch,
    ...over,
});

const renderPage = (context: PostpaidOverviewState) =>
    render(
        <MemoryRouter initialEntries={['/system-user/postpaid/overview']}>
            <PostpaidOverviewContext.Provider value={context}>
                <PostpaidOverview />
            </PostpaidOverviewContext.Provider>
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ now: new Date('2026-11-30T13:00:00.000Z'), toFake: ['Date'] });
});

afterEach(() => {
    vi.useRealTimers();
});

describe('PostpaidOverview', () => {
    it('shows the four waiting cards with their lines and tab links', () => {
        renderPage(contextOf());

        expect(screen.getByText('Postpaid')).toBeInTheDocument();
        expect(
            screen.getByText('What’s waiting for you today, and how Postpaid accounts are doing.')
        ).toBeInTheDocument();

        const applications = screen.getByLabelText('Applications');
        expect(within(applications).getByText('4')).toBeInTheDocument();
        expect(within(applications).getByText('need you')).toBeInTheDocument();
        expect(
            within(applications).getByText('2 new, 2 in review. The oldest has waited 2 days.')
        ).toBeInTheDocument();
        expect(within(applications).getByText('Open applications').closest('a')).toHaveAttribute(
            'href',
            '/system-user/postpaid/applications?tab=open'
        );

        const approvals = screen.getByLabelText('Approvals');
        expect(within(approvals).getByText('waiting for you')).toBeInTheDocument();
        expect(
            within(approvals).getByText('A new account limit and a settings change.')
        ).toBeInTheDocument();
        expect(within(approvals).getByText('Open approvals').closest('a')).toHaveAttribute(
            'href',
            '/system-user/postpaid/approvals?tab=waitingForMe'
        );

        const payments = screen.getByLabelText('Bank transfers');
        expect(within(payments).getByText('to verify')).toBeInTheDocument();
        expect(
            within(payments).getByText(
                '₹ 20,770.50 submitted against bills. 1 over the SLA, the oldest for 30 h.'
            )
        ).toBeInTheDocument();
        expect(within(payments).getByText('Verify payments').closest('a')).toHaveAttribute(
            'href',
            '/system-user/postpaid/payments?tab=toVerify'
        );

        const paused = screen.getByLabelText('Paused accounts');
        expect(within(paused).getByText('paused')).toBeInTheDocument();
        expect(
            within(paused).getByText('1 for an overdue bill, 1 by an admin.')
        ).toBeInTheDocument();
        expect(within(paused).getByText('Open accounts').closest('a')).toHaveAttribute(
            'href',
            '/system-user/postpaid/accounts?tab=frozen'
        );
    });

    it('lists what is next, oldest first, with the right action and link per kind', () => {
        renderPage(contextOf());

        const table = screen.getByLabelText('Next up');
        expect(within(table).getByText('5 items')).toBeInTheDocument();
        expect(
            within(table).getByText('Everything waiting on Postpaid ops, oldest first.')
        ).toBeInTheDocument();
        expect(within(table).getAllByText('Application')).toHaveLength(2);
        expect(within(table).getByText('Bank transfer')).toBeInTheDocument();
        expect(within(table).getAllByText('Approval')).toHaveLength(2);
        expect(
            within(table).getByText('In review · score 78 · ₹ 90,000.00, within your limit')
        ).toBeInTheDocument();
        expect(within(table).getByText('Requested by Anil Kumar')).toBeInTheDocument();
        expect(within(table).getAllByText('2 days')).toHaveLength(2);

        expect(within(table).getByText('Continue').closest('a')).toHaveAttribute(
            'href',
            '/system-user/postpaid/applications/70'
        );
        expect(within(table).getByText('Start review').closest('a')).toHaveAttribute(
            'href',
            '/system-user/postpaid/applications/71'
        );
        expect(within(table).getByText('Verify').closest('a')).toHaveAttribute(
            'href',
            '/system-user/postpaid/payments?tab=toVerify&open=31'
        );
        const reviews = within(table)
            .getAllByText('Review')
            .map(el => el.closest('a'));
        expect(reviews[0]).toHaveAttribute(
            'href',
            '/system-user/postpaid/approvals?tab=waitingForMe&open=14'
        );
        expect(reviews[1]).toHaveAttribute(
            'href',
            '/system-user/postpaid/approvals?tab=mine&open=15'
        );
    });

    it('shows the setup checklist as ready with every row linked', () => {
        renderPage(contextOf());

        const setup = screen.getByLabelText('Setup');
        expect(within(setup).getByText('Ready')).toBeInTheDocument();
        expect(
            within(setup).getByText(
                'Due 20 days after each bill · grace 3 days · approval limit ₹ 1,00,000.00'
            )
        ).toBeInTheDocument();
        expect(within(setup).getByText('Default (25-06) v2 is live')).toBeInTheDocument();
        expect(
            within(setup).getByText('Default v1 is live, with a draft in progress')
        ).toBeInTheDocument();
        expect(within(setup).getByText('1 change waiting for approval')).toBeInTheDocument();
        expect(within(setup).getByText('Settings change #14 from Anil Kumar')).toBeInTheDocument();
        const links = within(setup)
            .getAllByText('Open')
            .map(el => el.getAttribute('href'));
        expect(links).toEqual([
            '/system-user/postpaid/settings',
            '/system-user/postpaid/forms/6',
            '/system-user/postpaid/rule-engines/3',
        ]);
        expect(within(setup).getByText('Review')).toHaveAttribute(
            'href',
            '/system-user/postpaid/approvals?tab=waitingForMe&open=14'
        );
        expect(
            screen.queryByText(
                'Corporates can apply only while settings, a live form and a default rule engine all exist.'
            )
        ).not.toBeInTheDocument();
    });

    it('flags a missing setup and skips the due date without settings', () => {
        renderPage(
            contextOf({
                overview: {
                    ...overview,
                    setup: {
                        settings: null,
                        activeForm: null,
                        defaultEngine: null,
                        pendingChanges: [],
                    },
                    portfolio: {
                        ...overview.portfolio,
                        billRun: { ...overview.portfolio.billRun, dueToday: 0 },
                    },
                },
            })
        );

        const setup = screen.getByLabelText('Setup');
        expect(within(setup).getByText('Not ready')).toBeInTheDocument();
        expect(within(setup).getByText('Not configured yet')).toBeInTheDocument();
        expect(within(setup).getByText('No form is live yet')).toBeInTheDocument();
        expect(within(setup).getByText('No default rule engine yet')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Corporates can apply only while settings, a live form and a default rule engine all exist.'
            )
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                'Bills are issued on each account’s own date: 0 accounts today, 1 account in the next 7 days.'
            )
        ).toBeInTheDocument();
    });

    it('sums up the portfolio and the bills due in the coming days', () => {
        renderPage(contextOf());

        const portfolio = screen.getByLabelText('Portfolio');
        expect(within(portfolio).getByText('18 · 16 active, 2 paused')).toBeInTheDocument();
        expect(within(portfolio).getByText('₹ 14,85,000.00')).toBeInTheDocument();
        expect(within(portfolio).getByText('Used ₹ 3,92,640.50')).toBeInTheDocument();
        expect(within(portfolio).getByText('26%')).toBeInTheDocument();
        expect(
            within(portfolio).getByText(
                'Bills are issued on each account’s own date: 3 accounts today, 1 account in the next 7 days.'
            )
        ).toBeInTheDocument();
    });

    it('shows a skeleton while loading, an empty queue, and a retry when the load failed', () => {
        const { unmount, container } = renderPage(contextOf({ overview: null, isLoading: true }));
        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        unmount();

        const empty = renderPage(
            contextOf({
                overview: {
                    ...overview,
                    nextUp: [],
                    counts: {
                        ...overview.counts,
                        applications: {
                            ...overview.counts.applications,
                            submitted: 0,
                            inReview: 0,
                            needingMe: 0,
                        },
                        approvalsWaitingForMe: 0,
                        approvalsByType: {
                            application: 0,
                            limitChange: 0,
                            ruleEngine: 0,
                            onboardingForm: 0,
                            settings: 0,
                            paymentVerification: 0,
                            paymentReversal: 0,
                        },
                        paymentsToVerify: 0,
                        accounts: {
                            ...overview.counts.accounts,
                            frozen: 0,
                            frozenOverdue: 0,
                            frozenManual: 0,
                        },
                    },
                },
            })
        );
        expect(screen.getAllByText('Nothing is waiting for you.')).toHaveLength(2);
        expect(screen.getByText('Nothing to review right now.')).toBeInTheDocument();
        expect(screen.getByText('No transfers to check.')).toBeInTheDocument();
        expect(screen.getByText('No account is paused.')).toBeInTheDocument();
        empty.unmount();

        renderPage(contextOf({ overview: null, isLoading: false, loadFailed: true }));
        expect(screen.getByText('The overview could not be loaded')).toBeInTheDocument();
        screen.getByText('Try again').click();
        expect(refetch).toHaveBeenCalledTimes(1);
    });
});

describe('approvalsLine', () => {
    it('counts and joins the pending kinds in plain words', () => {
        const base = overview.counts;
        expect(
            approvalsLine({
                ...base,
                approvalsByType: {
                    application: 2,
                    limitChange: 1,
                    ruleEngine: 0,
                    onboardingForm: 1,
                    settings: 0,
                    paymentVerification: 0,
                    paymentReversal: 0,
                },
            })
        ).toBe('2 new account limits, a limit change and a form publish.');
        expect(
            approvalsLine({
                ...base,
                approvalsByType: {
                    application: 0,
                    limitChange: 0,
                    ruleEngine: 1,
                    onboardingForm: 0,
                    settings: 0,
                    paymentVerification: 0,
                    paymentReversal: 0,
                },
            })
        ).toBe('A rule engine publish.');
    });
});
