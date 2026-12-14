import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    getActiveSessions,
    revokeActiveSession,
    revokeOtherActiveSessions,
} from '../../api/activeSessions';
import { ActiveSession } from '../../types/activeSessions';

export default function useActiveSessions() {
    const dispatch = useAppDispatch();
    const [sessions, setSessions] = useState<ActiveSession[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [isRevoking, setIsRevoking] = useState(false);

    const loadSessions = useCallback(async () => {
        setIsLoading(true);
        const data = await getActiveSessions();
        if (data) setSessions(data);
        setLoadFailed(!data);
        setIsLoading(false);
    }, []);

    const refreshSessions = useCallback(async () => {
        const data = await getActiveSessions();
        if (data) {
            setSessions(data);
            setLoadFailed(false);
        }
    }, []);

    useEffect(() => {
        loadSessions();
    }, [loadSessions]);

    const revokeSession = async (id: string) => {
        setIsRevoking(true);
        const res = await revokeActiveSession(id);
        if (res) {
            setSessions(current => current.filter(session => session.id !== id));
            dispatch(
                showToast({
                    variant: 'success',
                    description: res.message || 'Session logged out successfully',
                })
            );
        }
        await refreshSessions();
        setIsRevoking(false);
    };

    const revokeOtherSessions = async () => {
        setIsRevoking(true);
        const res = await revokeOtherActiveSessions();
        if (res) {
            setSessions(current => current.filter(session => session.isCurrent));
            dispatch(
                showToast({
                    variant: 'success',
                    description: res.message || 'All other sessions logged out successfully',
                })
            );
        }
        await refreshSessions();
        setIsRevoking(false);
    };

    return {
        sessions,
        isLoading,
        loadFailed,
        isRevoking,
        reload: loadSessions,
        revokeSession,
        revokeOtherSessions,
    };
}
