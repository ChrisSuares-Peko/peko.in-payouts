import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidCustomers } from '../api/postpaidCustomers';
import {
    PostpaidCustomerFilters,
    PostpaidCustomerRow,
    PostpaidCustomerTotals,
} from '../types/postpaidCustomers';

const NO_TOTALS: PostpaidCustomerTotals = { outstanding: 0, billedUnpaid: 0, unbilledSpend: 0 };

export const usePostpaidCustomers = (filters: PostpaidCustomerFilters) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [rows, setRows] = useState<PostpaidCustomerRow[]>([]);
    const [count, setCount] = useState(0);
    const [totals, setTotals] = useState<PostpaidCustomerTotals>(NO_TOTALS);
    const [isLoading, setIsLoading] = useState(true);

    const load = useCallback(async () => {
        setIsLoading(true);
        const data = await getPostpaidCustomers({ userId: id, userType: role, ...filters });
        setRows(data ? data.entries : []);
        setCount(data ? data.recordsTotal : 0);
        setTotals(data && data.totals ? data.totals : NO_TOTALS);
        setIsLoading(false);
    }, [id, role, filters]);

    useEffect(() => {
        load();
    }, [load]);

    return { rows, count, totals, isLoading, refetch: load };
};

export default usePostpaidCustomers;
