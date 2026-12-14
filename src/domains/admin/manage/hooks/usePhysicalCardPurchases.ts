import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPhysicalCardPurchases } from '../api/corporateCardPhysicalPurchases';
import {
    PhysicalPurchaseRow,
    PhysicalPurchaseState,
    PhysicalPurchasesListPayload,
} from '../types/corporateCardPhysicalPurchases';

type Summary = Partial<Record<PhysicalPurchaseState | 'total', number>>;

const usePhysicalCardPurchases = (filters: PhysicalPurchasesListPayload) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [count, setCount] = useState(0);
    const [summary, setSummary] = useState<Summary>({});
    const [tableData, setTableData] = useState<PhysicalPurchaseRow[]>([]);

    // `silent` refreshes the rows in place after an action, so the table never blinks back to a skeleton.
    const getData = useCallback(
        async (silent = false) => {
            if (!silent) setIsLoading(true);
            const res = await getPhysicalCardPurchases({ userId: id, userType: role, ...filters });
            if (res) {
                setTableData(res.data);
                setCount(res.recordsTotal);
                setSummary(res.summary);
            } else {
                setTableData([]);
                setCount(0);
                setSummary({});
            }
            setIsLoading(false);
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [id, role, filters.page, filters.itemsPerPage, filters.state, filters.search]
    );

    useEffect(() => {
        getData();
    }, [getData]);

    return { isLoading, tableData, count, summary, refetch: getData };
};

export default usePhysicalCardPurchases;
