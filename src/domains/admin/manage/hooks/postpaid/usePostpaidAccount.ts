import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getAccount } from '../../api/postpaid/accounts';
import { PostpaidAccountDetail } from '../../types/postpaid/accounts';

const usePostpaidAccount = (accountId: string | null) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [detail, setDetail] = useState<PostpaidAccountDetail | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);

    const refetch = useCallback(async () => {
        if (!accountId) {
            setIsLoading(false);
            setLoadFailed(true);
            return;
        }
        setIsLoading(true);
        const res = await getAccount(role, id, accountId);
        if (res) {
            setDetail(res);
            setLoadFailed(false);
        } else {
            setDetail(null);
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id, accountId]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { detail, isLoading, loadFailed, refetch };
};

export default usePostpaidAccount;
