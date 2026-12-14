import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getLeaveActivity, getLeaveOverview } from '../api/leaves';
import { LeaveActivityItem, LeaveOverview } from '../types';

// ESS → Leave → Overview: the leave home (balances, per-event types, upcoming leave, next
// holiday, banners) and Recent activity. `refresh` reloads both, e.g. after a request is sent.
export const useLeaveOverview = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [overview, setOverview] = useState<LeaveOverview | null>(null);
    const [activity, setActivity] = useState<LeaveActivityItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    const refresh = useCallback(async () => {
        const scope = { userType: role, userId: id };
        setLoading(true);
        try {
            const [nextOverview, nextActivity] = await Promise.all([
                getLeaveOverview(scope),
                getLeaveActivity(scope),
            ]);
            setOverview(nextOverview);
            setActivity(nextActivity);
            setFailed(false);
        } catch {
            setFailed(true);
        } finally {
            setLoading(false);
        }
    }, [role, id]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    return { overview, activity, loading, failed, refresh };
};
