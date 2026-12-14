import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getMyTeamAccess } from '../api/leaves';
import { MyTeamAccess } from '../types';

/**
 * Whether this employee sees My team (direct reports, a named leave approver, or requests
 * waiting for them) and how many requests wait. Hidden until known, and when the check fails.
 */
export const useMyTeamAccess = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [access, setAccess] = useState<MyTeamAccess | null>(null);

    const refresh = useCallback(async () => {
        try {
            setAccess(await getMyTeamAccess({ userType: role, userId: id }));
        } catch {
            setAccess(null);
        }
    }, [role, id]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    return { access, refresh };
};
