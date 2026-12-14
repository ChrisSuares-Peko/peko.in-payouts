import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPayments } from '../../api/postpaid/payments';
import {
    PaymentsCounts,
    PaymentsListPayload,
    PostpaidPaymentRow,
} from '../../types/postpaid/payments';

const usePostpaidPayments = (filters: PaymentsListPayload) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [count, setCount] = useState(0);
    const [counts, setCounts] = useState<PaymentsCounts | null>(null);
    const [tableData, setTableData] = useState<PostpaidPaymentRow[]>([]);

    const getData = useCallback(async () => {
        setIsLoading(true);
        const res = await getPayments({ userId: id, userType: role, ...filters });
        if (res) {
            setTableData(res.data);
            setCount(res.recordsTotal);
            if (res.counts) setCounts(res.counts);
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
        filters.method,
        filters.searchText,
    ]);

    useEffect(() => {
        getData();
    }, [getData]);

    return { isLoading, tableData, count, counts, refetch: getData };
};

export default usePostpaidPayments;
