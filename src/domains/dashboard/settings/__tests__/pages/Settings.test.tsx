import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { checkSubServiceAccessCorporate } from '@utils/checkAccess';

import Settings from '../../pages/Settings';

vi.mock('@utils/checkAccess', () => ({ checkSubServiceAccessCorporate: vi.fn() }));
vi.mock('@src/domains/failed/pages/ServiceUnavailable', () => ({
    default: () => <div>service-unavailable</div>,
}));
vi.mock('@src/domains/dashboard/Reports/components/ReportScheduling', () => ({
    default: () => <div>scheduling-reports-cards</div>,
}));
vi.mock('../../components/UserManagement', () => ({ default: () => <div>user-management</div> }));
vi.mock('../../components/BillingAndSavedCards', () => ({ default: () => <div>billing</div> }));
vi.mock('../../components/SubscriptionPlans', () => ({ default: () => <div>plans</div> }));
vi.mock('../../components/security/Security', () => ({ default: () => <div>security</div> }));
vi.mock('../../components/ConnectedApps', () => ({ default: () => <div>connected-apps</div> }));

const renderSettings = (search = '', state?: { activeTab: string }) =>
    render(
        <MemoryRouter initialEntries={[{ pathname: '/settings', search, state }]}>
            <Settings />
        </MemoryRouter>
    );

const tabLabels = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('.ant-tabs-tab')).map(tab => tab.textContent);

beforeEach(() => {
    vi.clearAllMocks();
    (checkSubServiceAccessCorporate as any).mockReturnValue(true);
});

describe('Settings tabs', () => {
    it('lists Scheduling Reports last, gated by its own Settings sub-label like every other tab', () => {
        const { container } = renderSettings();

        expect(tabLabels(container)).toEqual([
            'User Management',
            'Billing & Saved Cards',
            'Subscription Plans',
            'Referrals',
            'Integrations',
            'Security',
            'Connected Apps',
            'Scheduling Reports',
        ]);
        expect(checkSubServiceAccessCorporate).toHaveBeenCalledWith(
            'Settings',
            'Scheduling Reports'
        );
        expect(checkSubServiceAccessCorporate).toHaveBeenCalledWith('Settings', 'User Management');
    });

    it('hides Scheduling Reports until its sub-label is granted', () => {
        (checkSubServiceAccessCorporate as any).mockImplementation(
            (_: string, label: string) => label !== 'Scheduling Reports'
        );
        renderSettings();

        expect(screen.queryByText('Scheduling Reports')).toBeNull();
        expect(screen.getByText('Connected Apps')).toBeInTheDocument();
    });

    it('opens Scheduling Reports from the activeTab query the Reports page links to', () => {
        renderSettings('?activeTab=scheduling-reports');

        expect(screen.getByText('scheduling-reports-cards')).toBeInTheDocument();
    });

    it('still opens a tab from its raw key in the location state', () => {
        renderSettings('', { activeTab: '3' });

        expect(screen.getByText('plans')).toBeInTheDocument();
    });

    it('opens User Management by default', () => {
        renderSettings();

        expect(screen.getByText('user-management')).toBeInTheDocument();
    });

    it('falls back to the first visible tab when the asked tab is not granted', () => {
        (checkSubServiceAccessCorporate as any).mockImplementation(
            (_: string, label: string) => label !== 'Scheduling Reports'
        );
        renderSettings('?activeTab=scheduling-reports');

        expect(screen.getByText('user-management')).toBeInTheDocument();
    });

    it('shows the unavailable page when no tab is granted', () => {
        (checkSubServiceAccessCorporate as any).mockReturnValue(false);
        renderSettings();

        expect(screen.getByText('service-unavailable')).toBeInTheDocument();
    });
});
