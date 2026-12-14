import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import PostpaidSidebar from '../../../../component/postpaid/common/PostpaidSidebar';
import {
    PostpaidOverviewContext,
    PostpaidOverviewState,
} from '../../../../hooks/postpaid/usePostpaidOverview';
import { PostpaidOverview } from '../../../../types/postpaid/overview';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => navigateMock,
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
}));

const withPostpaid = (groups: unknown[], hasAccess = true) => ({
    reducer: {
        services: {
            services: { data: [{ serviceCategory: 'Postpaid', hasAccess, services: groups }] },
        },
    },
});

const allGranted = [
    {
        category: 'Operations',
        hasAccess: true,
        services: [
            { service: 'Applications', hasAccess: true },
            { service: 'Approvals', hasAccess: true },
            { service: 'Payments', hasAccess: false },
            { service: 'Accounts', hasAccess: true },
        ],
    },
    {
        category: 'Setup',
        hasAccess: true,
        services: [
            { service: 'Rule Engines', hasAccess: true },
            { service: 'Forms', hasAccess: false },
            { service: 'Settings', hasAccess: true },
        ],
    },
];

const overviewState = (counts: Partial<PostpaidOverview['counts']>): PostpaidOverviewState => ({
    overview: { counts, portfolio: {}, setup: {}, nextUp: [] } as unknown as PostpaidOverview,
    isLoading: false,
    loadFailed: false,
    refetch: vi.fn(),
});

const renderSidebar = (
    route = '/system-user/postpaid/overview',
    state: PostpaidOverviewState | null = null,
    onNavigate?: () => void
) =>
    render(
        <MemoryRouter initialEntries={[route]}>
            <PostpaidOverviewContext.Provider value={state}>
                <PostpaidSidebar onNavigate={onNavigate} />
            </PostpaidOverviewContext.Provider>
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector(withPostpaid(allGranted))
    );
});

describe('PostpaidSidebar', () => {
    it('shows Overview, only the granted pages split into ops and setup, and the way back', () => {
        renderSidebar();

        ['Overview', 'Applications', 'Approvals', 'Accounts', 'Rule engines', 'Settings'].forEach(
            label => expect(screen.getByText(label)).toBeInTheDocument()
        );
        expect(screen.queryByText('Payments')).not.toBeInTheDocument();
        expect(screen.queryByText('Forms')).not.toBeInTheDocument();
        expect(document.querySelectorAll('.ant-menu-item-divider')).toHaveLength(1);
        expect(screen.getByText('Back to Admin')).toBeInTheDocument();
        expect(screen.getByText('Postpaid')).toBeInTheDocument();
    });

    it('badges what is waiting from the overview and never shows a zero', () => {
        renderSidebar(
            '/system-user/postpaid/overview',
            overviewState({
                applications: { needingMe: 4 } as PostpaidOverview['counts']['applications'],
                approvalsWaitingForMe: 0,
                paymentsToVerify: 2,
            })
        );

        expect(screen.getByTitle('4 waiting')).toBeInTheDocument();
        expect(screen.queryByTitle('0 waiting')).not.toBeInTheDocument();
        expect(screen.queryByTitle('2 waiting')).not.toBeInTheDocument();
    });

    it('marks the page of a detail route as selected and navigates on click', () => {
        const onNavigate = vi.fn();
        renderSidebar('/system-user/postpaid/applications/5', null, onNavigate);

        expect(screen.getByText('Applications').closest('.ant-menu-item')).toHaveClass(
            'ant-menu-item-selected'
        );

        fireEvent.click(screen.getByText('Settings'));
        expect(navigateMock).toHaveBeenCalledWith('/system-user/postpaid/settings');
        expect(onNavigate).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByText('Back to Admin'));
        expect(navigateMock).toHaveBeenLastCalledWith('/system-user/dashboard');
    });

    it('explains an empty menu when the category is granted but no page is', () => {
        (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
            selector(withPostpaid([]))
        );
        renderSidebar();

        expect(screen.getByText('Overview')).toBeInTheDocument();
        expect(
            screen.getByText('No Postpaid pages are enabled for your role.')
        ).toBeInTheDocument();
    });
});
