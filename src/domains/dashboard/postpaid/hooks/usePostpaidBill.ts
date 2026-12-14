import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidBill } from '../api/postpaidApi';
import { BillDetail } from '../types';

const usePostpaidBill = (billMonth: string) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [bill, setBill] = useState<BillDetail | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);

    const refetch = useCallback(async () => {
        setIsLoading(true);
        const res = await getPostpaidBill({ userType: role, userId: id }, billMonth);
        if (res) {
            setBill(res);
            setLoadFailed(false);
        } else {
            setBill(null);
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id, billMonth]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { bill, isLoading, loadFailed, refetch };
};

export default usePostpaidBill;
