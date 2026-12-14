import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getLatestTicket } from '../api/index';

type LatestTicketState =
    | { status: 'loading' | 'failed'; lastRaisedAt: null }
    | { status: 'loaded'; lastRaisedAt: string | null };

const LOADING: LatestTicketState = { status: 'loading', lastRaisedAt: null };
const FAILED: LatestTicketState = { status: 'failed', lastRaisedAt: null };

const toLatestTicketState = (lastRaisedAt: unknown): LatestTicketState => {
    if (lastRaisedAt === null) return { status: 'loaded', lastRaisedAt: null };
    if (typeof lastRaisedAt === 'string' && !Number.isNaN(Date.parse(lastRaisedAt))) {
        return { status: 'loaded', lastRaisedAt };
    }
    return FAILED;
};

export const useLatestTicket = (module: string, enabled = true) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [latest, setLatest] = useState<LatestTicketState>(LOADING);

    useEffect(() => {
        if (!enabled) return undefined;
        let isCurrent = true;
        setLatest(LOADING);
        const load = async () => {
            const data = await getLatestTicket({ userId: id, userType: role, module });
            if (!isCurrent) return;
            setLatest(data ? toLatestTicketState(data.lastRaisedAt) : FAILED);
        };
        load();
        return () => {
            isCurrent = false;
        };
    }, [enabled, id, role, module]);

    return {
        lastRaisedAt: latest.lastRaisedAt,
        isLoading: enabled && latest.status === 'loading',
        hasFailed: latest.status === 'failed',
    };
};
