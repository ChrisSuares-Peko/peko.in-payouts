import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { getPostpaidJournals, retryPostpaidJournal } from '../api/postpaidJournals';
import { PostpaidJournalEntry, PostpaidJournalFilters } from '../types/postpaidJournals';

export const usePostpaidJournals = (filters: PostpaidJournalFilters) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [rows, setRows] = useState<PostpaidJournalEntry[]>([]);
    const [count, setCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    const load = useCallback(async () => {
        setIsLoading(true);
        const data = await getPostpaidJournals({ userId: id, userType: role, ...filters });
        const fresh = data ? data.entries : [];
        setRows(fresh);
        setCount(data ? data.recordsTotal : 0);
        setIsLoading(false);
        return fresh;
    }, [id, role, filters]);

    useEffect(() => {
        load();
    }, [load]);

    return { rows, count, isLoading, refetch: load };
};

export const usePostpaidJournalRetry = (onDone: () => Promise<unknown>) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [retryingId, setRetryingId] = useState<string | null>(null);

    const retry = useCallback(
        async (paymentId: string) => {
            setRetryingId(paymentId);
            const result = await retryPostpaidJournal({ userId: id, userType: role, paymentId });
            setRetryingId(null);
            let variant: 'success' | 'warning' | 'error' = 'error';
            if (result.ok) variant = result.data.inBooks ? 'success' : 'warning';
            dispatch(showToast({ description: result.message, variant }));
            await onDone();
        },
        [dispatch, id, role, onDone]
    );

    return { retryingId, retry };
};
