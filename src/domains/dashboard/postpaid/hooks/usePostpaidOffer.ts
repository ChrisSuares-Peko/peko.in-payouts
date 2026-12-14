import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidOffer } from '../api/postpaidApi';
import { PostpaidAccount, PostpaidOffer } from '../types';

const usePostpaidOffer = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [offer, setOffer] = useState<PostpaidOffer | null>(null);
    const [account, setAccount] = useState<PostpaidAccount | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);

    const refetch = useCallback(async () => {
        setIsLoading(true);
        const res = await getPostpaidOffer({ userType: role, userId: id });
        if (res) {
            setOffer(res.offer);
            setAccount(res.account);
            setLoadFailed(false);
        } else {
            setOffer(null);
            setAccount(null);
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { offer, account, isLoading, loadFailed, refetch };
};

export default usePostpaidOffer;
