import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidStatement } from '../api/postpaidApi';
import { PostpaidStatement } from '../types';

const usePostpaidStatement = (billMonth: string) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [statement, setStatement] = useState<PostpaidStatement | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);

    const refetch = useCallback(async () => {
        setIsLoading(true);
        const res = await getPostpaidStatement({ userType: role, userId: id }, billMonth);
        if (res) {
            setStatement(res);
            setLoadFailed(false);
        } else {
            setStatement(null);
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id, billMonth]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { statement, isLoading, loadFailed, refetch };
};

export default usePostpaidStatement;
