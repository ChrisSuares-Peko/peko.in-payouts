import { render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { useProgressApi } from '../../hooks/dashboardHooks/useProgressApi';
import LandingPage from '../../pages/LandingPage';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('../../hooks/dashboardHooks/useProgressApi', () => ({
    useProgressApi: vi.fn(),
}));

vi.mock('../../hooks/dashboardHooks/useDashboardApi', () => ({
    fetchDashboardData: vi.fn(),
}));

vi.mock('../../pages/WelcomePage', () => ({
    default: () => <div data-testid="welcome-wizard" />,
}));

vi.mock('../../pages/Dash', () => ({
    default: () => <div data-testid="dashboard" />,
}));

vi.mock('../../components/Dashboard/ActivitySkeleton', () => ({
    default: () => <div data-testid="skeleton" />,
}));

// Mutable store/progress state the mocks read on every render, so a test can simulate a
// /progress refetch (e.g. after adding a salary component) by changing it and rerendering.
let payrollAuth: { progress: string; isSkippedDasboard: boolean };
let isLoading: boolean;

const renderLanding = () => render(<LandingPage />);

// LandingPage lazy-loads both screens; the first load of each chunk can be slow under the
// test runner, so wait generously for them.
const WAIT = { timeout: 10000 };
const findWizard = () => screen.findByTestId('welcome-wizard', {}, WAIT);
const findDashboard = () => screen.findByTestId('dashboard', {}, WAIT);

describe('Payroll LandingPage — onboarding wizard vs dashboard', { timeout: 30000 }, () => {
    beforeAll(async () => {
        // Warm both (mocked) lazy chunks so the per-test waits measure the page's logic.
        await import('../../pages/WelcomePage');
        await import('../../pages/Dash');
    });

    beforeEach(() => {
        vi.clearAllMocks();
        payrollAuth = { progress: '0%', isSkippedDasboard: false };
        isLoading = true;
        (useAppDispatch as Mock).mockReturnValue(vi.fn());
        (useAppSelector as Mock).mockImplementation((selector: any) =>
            selector({ reducer: { payrollAuth, auth: { role: 'corporate', id: 1 } } })
        );
        (useProgressApi as Mock).mockImplementation(() => ({ isLoading, setRefresh: vi.fn() }));
    });

    it('stays on the wizard when progress reaches 100% while the wizard is open (salary component added mid-onboarding)', async () => {
        // First /progress: onboarding not complete -> wizard.
        payrollAuth = { progress: '50%', isSkippedDasboard: false };
        isLoading = false;
        const { rerender } = renderLanding();
        expect(await findWizard()).toBeTruthy();

        // Adding a salary component refetches /progress, which now reads 100%.
        payrollAuth = { progress: '100%', isSkippedDasboard: false };
        rerender(<LandingPage />);

        expect(await findWizard()).toBeTruthy();
        expect(screen.queryByTestId('dashboard')).toBeNull();
    });

    it('leaves the wizard for the dashboard via Skip / Go to Dashboard (isSkippedDasboard)', async () => {
        payrollAuth = { progress: '50%', isSkippedDasboard: false };
        isLoading = false;
        const { rerender } = renderLanding();
        expect(await findWizard()).toBeTruthy();

        payrollAuth = { progress: '100%', isSkippedDasboard: true };
        rerender(<LandingPage />);

        expect(await findDashboard()).toBeTruthy();
        expect(screen.queryByTestId('welcome-wizard')).toBeNull();
    });

    it('shows the dashboard when onboarding is already complete on arrival', async () => {
        payrollAuth = { progress: '100%', isSkippedDasboard: false };
        isLoading = false;
        renderLanding();

        expect(await findDashboard()).toBeTruthy();
        expect(screen.queryByTestId('welcome-wizard')).toBeNull();
    });

    it('shows the wizard when onboarding is not complete on arrival', async () => {
        payrollAuth = { progress: '75%', isSkippedDasboard: false };
        isLoading = false;
        renderLanding();

        expect(await findWizard()).toBeTruthy();
        expect(screen.queryByTestId('dashboard')).toBeNull();
    });

    it('shows the dashboard for a user who skipped onboarding earlier, even below 100%', async () => {
        payrollAuth = { progress: '50%', isSkippedDasboard: true };
        isLoading = false;
        renderLanding();

        expect(await findDashboard()).toBeTruthy();
    });

    it('decides from the loaded progress, not from a stale value while /progress is still loading', async () => {
        // Still loading with a stale 100% in the store: dashboard shown as before.
        payrollAuth = { progress: '100%', isSkippedDasboard: false };
        isLoading = true;
        const { rerender } = renderLanding();
        expect(await findDashboard()).toBeTruthy();

        // /progress resolves below 100% -> wizard, and it then stays even if progress hits 100%.
        payrollAuth = { progress: '50%', isSkippedDasboard: false };
        isLoading = false;
        rerender(<LandingPage />);
        expect(await findWizard()).toBeTruthy();

        payrollAuth = { progress: '100%', isSkippedDasboard: false };
        rerender(<LandingPage />);
        expect(await findWizard()).toBeTruthy();
    });
});
