import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidWallet } from '../api/postpaidApi';
import { PostpaidWallet } from '../types';

const usePostpaidWallet = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [wallet, setWallet] = useState<PostpaidWallet | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);

    const refetch = useCallback(async () => {
        const res = await getPostpaidWallet({ userType: role, userId: id });
        if (res) {
            setWallet(res.wallet);
            setLoadFailed(false);
        } else {
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { wallet, isLoading, loadFailed, refetch };
};

export default usePostpaidWallet;
