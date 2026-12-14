import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidTransactions } from '../api/postpaidApi';
import { CreditTransaction, TransactionsQuery } from '../types';

const usePostpaidTransactions = (query: TransactionsQuery) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [rows, setRows] = useState<CreditTransaction[]>([]);
    const [count, setCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    const refetch = useCallback(async () => {
        setIsLoading(true);
        const res = await getPostpaidTransactions({ userType: role, userId: id }, query);
        if (res) {
            setRows(res.rows);
            setCount(res.count);
        } else {
            setRows([]);
            setCount(0);
        }
        setIsLoading(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [role, id, query.page, query.itemsPerPage, query.service, query.from, query.to, query.q]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { rows, count, isLoading, refetch };
};

export default usePostpaidTransactions;
