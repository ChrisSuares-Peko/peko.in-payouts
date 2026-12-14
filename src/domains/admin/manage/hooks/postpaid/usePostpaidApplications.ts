import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getApplications } from '../../api/postpaid/applications';
import {
    ApplicationsCounts,
    ApplicationsListPayload,
    PostpaidApplicationRow,
} from '../../types/postpaid/applications';

const usePostpaidApplications = (filters: ApplicationsListPayload) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [count, setCount] = useState(0);
    const [counts, setCounts] = useState<ApplicationsCounts | null>(null);
    const [tableData, setTableData] = useState<PostpaidApplicationRow[]>([]);

    const getData = useCallback(async () => {
        setIsLoading(true);
        const res = await getApplications({ userId: id, userType: role, ...filters });
        if (res) {
            setTableData(res.data);
            setCount(res.recordsTotal);
            setCounts(res.counts);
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
        filters.sort,
    ]);

    useEffect(() => {
        getData();
    }, [getData]);

    return { isLoading, tableData, count, counts, refetch: getData };
};

export default usePostpaidApplications;
