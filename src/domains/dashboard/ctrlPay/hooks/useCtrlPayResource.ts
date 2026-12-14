import { useCallback, useEffect, useRef, useState } from 'react';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { failureMessage } from '../api/errors';

export const useCtrlPayResource = <T>(fetcher: () => Promise<T>) => {
    const dispatch = useAppDispatch();
    const [data, setData] = useState<T | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const latestRequest = useRef(0);

    const load = useCallback(
        async (silent: boolean) => {
            latestRequest.current += 1;
            const request = latestRequest.current;
            if (!silent) setIsLoading(true);
            try {
                const result = await fetcher();
                if (request === latestRequest.current) setData(result);
            } catch (error) {
                const message = failureMessage(error);
                if (request === latestRequest.current && message) {
                    dispatch(showToast({ variant: 'error', description: message }));
                }
            } finally {
                if (request === latestRequest.current) setIsLoading(false);
            }
        },
        [dispatch, fetcher]
    );

    useEffect(() => {
        load(false);
    }, [load]);

    const refresh = useCallback(() => load(true), [load]);
    const retry = useCallback(() => load(false), [load]);

    return { data, isLoading, refresh, retry };
};
