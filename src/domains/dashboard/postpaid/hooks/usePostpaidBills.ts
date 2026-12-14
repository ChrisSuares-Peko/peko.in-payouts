import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidBills } from '../api/postpaidApi';
import { BillsQuery, PostpaidBill } from '../types';

const usePostpaidBills = (query: BillsQuery) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [rows, setRows] = useState<PostpaidBill[]>([]);
    const [count, setCount] = useState(0);
    const [totalDue, setTotalDue] = useState<string | number>('0.00');
    const [isLoading, setIsLoading] = useState(true);

    const refetch = useCallback(async () => {
        setIsLoading(true);
        const res = await getPostpaidBills({ userType: role, userId: id }, query);
        if (res) {
            setRows(res.rows);
            setCount(res.count);
            setTotalDue(res.totalDue ?? '0.00');
        } else {
            setRows([]);
            setCount(0);
            setTotalDue('0.00');
        }
        setIsLoading(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [role, id, query.page, query.itemsPerPage, query.year, query.q]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { rows, count, totalDue, isLoading, refetch };
};

export default usePostpaidBills;
