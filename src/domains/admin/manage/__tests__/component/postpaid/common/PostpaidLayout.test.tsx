import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';
import PostpaidLayout from '@src/layouts/PostpaidLayout';

import { getPostpaidOverview } from '../../../../api/postpaid/overview';
import PostpaidOverview from '../../../../component/postpaid/overview/PostpaidOverview';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('@src/hooks/useUserInfo', () => ({
    default: () => ({ isLoading: false, getUserServicesData: vi.fn(), getUserData: vi.fn() }),
}));

vi.mock('@src/hooks/useScreenSize', () => ({ default: () => ({ lg: true }) }));

vi.mock('@src/domains/auth/hooks/usePrivacyAcceptApi', () => ({
    default: () => ({ acceptPrivacyPolicyForUser: vi.fn(), isLoading: false }),
}));

vi.mock('@components/molecular/breadcrumbs/CustomBreadcrumb', () => ({
    default: () => <div data-testid="global-breadcrumb" />,
}));
vi.mock('@components/molecular/nav-section/horizontal/CustomHeader', () => ({
    default: () => <div data-testid="custom-header" />,
}));
vi.mock('@components/molecular/nav-section/horizontal/MobileHeader', () => ({
    default: () => <div />,
}));
vi.mock('@components/molecular/loaders/Spinner', () => ({ default: () => <div /> }));
vi.mock('@components/molecular/footer', () => ({ default: () => <div /> }));
vi.mock('@components/molecular/searchTree/SearchTree', () => ({ default: () => <div /> }));
vi.mock('@components/atomic/GenericTable', () => ({ default: () => <div /> }));

vi.mock('../../../../api/postpaid/overview', () => ({ getPostpaidOverview: vi.fn() }));

const state = {
    reducer: {
        auth: { showPrivacyPolicyModal: false, role: 'system_user', id: 1, username: 'postpaid1' },
        services: {
            services: {
                data: [
                    {
                        serviceCategory: 'Postpaid',
                        hasAccess: true,
                        services: [
                            {
                                category: 'Operations',
                                hasAccess: true,
                                services: [{ service: 'Applications', hasAccess: true }],
                            },
                        ],
                    },
                ],
            },
        },
    },
};

const overview = {
    counts: {
        applications: { submitted: 1, inReview: 2, needingMe: 3 },
        approvalsWaitingForMe: 0,
        approvalsByType: {},
        paymentsToVerify: 0,
        paymentsToVerifyAmount: '0.00',
        accounts: { all: 0, active: 0, frozen: 0, frozenOverdue: 0, frozenManual: 0 },
    },
    portfolio: {
        totalLimit: '0.00',
        used: '0.00',
        onHold: '0.00',
        billRun: {
            dueToday: 0,
            nextSevenDays: 0,
            bankTransferAccounts: 0,
        },
    },
    setup: { settings: null, activeForm: null, defaultEngine: null, pendingChanges: [] },
    nextUp: [],
};

describe('PostpaidLayout', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useAppSelector as unknown as Mock).mockImplementation((selector: any) => selector(state));
        (getPostpaidOverview as Mock).mockResolvedValue(overview);
    });

    it('frames the page with the Postpaid sidebar, header and breadcrumb, fetching the overview once for both', async () => {
        render(
            <MemoryRouter initialEntries={['/system-user/postpaid/overview']}>
                <PostpaidLayout>
                    <PostpaidOverview />
                </PostpaidLayout>
            </MemoryRouter>
        );

        expect(screen.getByTestId('global-breadcrumb')).toBeInTheDocument();
        expect(screen.getByTestId('custom-header')).toBeInTheDocument();
        expect(screen.getByText('Applications')).toBeInTheDocument();
        expect(screen.getByText('Back to Admin')).toBeInTheDocument();

        expect(await screen.findByTitle('3 waiting')).toBeInTheDocument();
        expect(screen.getByText('Waiting for you')).toBeInTheDocument();
        await waitFor(() => expect(getPostpaidOverview).toHaveBeenCalledTimes(1));
    });
});
