import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getAccounts } from '../../api/postpaid/accounts';
import {
    AccountsCounts,
    AccountsListPayload,
    AccountsTotals,
    PostpaidAccountRow,
} from '../../types/postpaid/accounts';

const usePostpaidAccounts = (filters: AccountsListPayload) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [count, setCount] = useState(0);
    const [counts, setCounts] = useState<AccountsCounts | null>(null);
    const [totals, setTotals] = useState<AccountsTotals | null>(null);
    const [tableData, setTableData] = useState<PostpaidAccountRow[]>([]);

    const getData = useCallback(async () => {
        setIsLoading(true);
        const res = await getAccounts({ userId: id, userType: role, ...filters });
        if (res) {
            setTableData(res.data);
            setCount(res.recordsTotal);
            if (res.counts) setCounts(res.counts);
            if (res.totals) setTotals(res.totals);
        } else {
            setTableData([]);
            setCount(0);
        }
        setIsLoading(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        id,
        role,
        filters.page,
        filters.itemsPerPage,
        filters.status,
        filters.searchText,
        filters.paymentMethod,
    ]);

    useEffect(() => {
        getData();
    }, [getData]);

    return { isLoading, tableData, count, counts, totals, refetch: getData };
};

export default usePostpaidAccounts;
