
import React, { Suspense, useEffect, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import ActivitySkeleton from '../components/Dashboard/ActivitySkeleton';
import { fetchDashboardData } from '../hooks/dashboardHooks/useDashboardApi';
import { useProgressApi } from '../hooks/dashboardHooks/useProgressApi';
import { setPayrollProgress } from '../slices/payrollAuth';

const WelcomePage = React.lazy(() => import('./WelcomePage'));
const Dashboard = React.lazy(() => import('./Dash'));

const LandingPage = () => {
    const { isLoading, setRefresh } = useProgressApi();
    const { progress, isSkippedDasboard } = useAppSelector(state => state.reducer.payrollAuth);
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();

    // Wizard vs Dashboard is decided once per visit, from the first /progress response.
    // Progress is refetched while the wizard is open (e.g. after adding a salary or
    // deduction component), and those 4 setup checks can reach 100% before the wizard is
    // finished — that used to swap the wizard for the Dashboard mid-step. Once started,
    // the wizard is only left via its own exits (Skip / Go to Dashboard sets
    // isSkippedDasboard, or a navigation away); the next visit decides afresh.
    const [startedInWizard, setStartedInWizard] = useState<boolean | null>(null);
    useEffect(() => {
        if (!isLoading && startedInWizard === null) {
            setStartedInWizard(progress !== '100%');
        }
    }, [isLoading, progress, startedInWizard]);
    const showDashboard = isSkippedDasboard || (progress === '100%' && !startedInWizard);

    // Fire /dashBoard and preload the Dash chunk immediately — in parallel with /progress.
    // By the time /progress resolves and Dash mounts, data is already cached or in-flight.
    useEffect(() => {
        fetchDashboardData(id, role);
        import('./Dash');
    }, [id, role]);

    useEffect(() => {
        if (!isLoading && progress !== '100%') {
            dispatch(setPayrollProgress({ showDashboard: false }));
        }
    }, [dispatch, progress, isLoading]);

    useEffect(() => {
        if (progress !== '100%') {
            import('./WelcomePage');
        }
    }, [progress]);

    if (isLoading && progress === '0%') {
        return <ActivitySkeleton />;
    }

    return (
        <Suspense fallback={<ActivitySkeleton />}>
            {showDashboard ? (
                <Dashboard />
            ) : (
                <WelcomePage setRefresh={setRefresh} />
            )}
        </Suspense>
    );
};

export default LandingPage;
