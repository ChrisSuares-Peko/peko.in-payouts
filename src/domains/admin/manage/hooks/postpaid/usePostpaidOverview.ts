import { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidOverview } from '../../api/postpaid/overview';
import { PostpaidNavCounts, PostpaidOverview } from '../../types/postpaid/overview';

export interface PostpaidOverviewState {
    overview: PostpaidOverview | null;
    isLoading: boolean;
    loadFailed: boolean;
    refetch: () => Promise<void>;
}

export const PostpaidOverviewContext = createContext<PostpaidOverviewState | null>(null);

export const usePostpaidOverviewState = () => useContext(PostpaidOverviewContext);

export const navCountsOf = (overview: PostpaidOverview | null): PostpaidNavCounts | null =>
    overview
        ? {
              applications: overview.counts.applications.needingMe,
              approvals: overview.counts.approvalsWaitingForMe,
              payments: overview.counts.paymentsToVerify,
          }
        : null;

const usePostpaidOverview = (): PostpaidOverviewState => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [overview, setOverview] = useState<PostpaidOverview | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);

    const refetch = useCallback(async () => {
        setIsLoading(true);
        const res = await getPostpaidOverview(role, id);
        if (res) {
            setOverview(res);
            setLoadFailed(false);
        } else {
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { overview, isLoading, loadFailed, refetch };
};

export default usePostpaidOverview;
