import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getMyRequests } from '../api/leaves';
import { MyRequestsFilter, MyRequestsPage } from '../types';

const PAGE_SIZE = 10;
const EMPTY: MyRequestsPage = {
    records: [],
    total: 0,
    counts: { all: 0, progress: 0, approved: 0, closed: 0 },
    page: 1,
    limit: PAGE_SIZE,
};

// ESS → Leave → My requests: the list for the chosen filter and page, with the counts.
export const useMyRequests = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [filter, setFilterState] = useState<MyRequestsFilter>('all');
    const [page, setPage] = useState(1);
    const [data, setData] = useState<MyRequestsPage>(EMPTY);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        setLoading(true);
        try {
            setData(
                await getMyRequests(
                    { userType: role, userId: id },
                    { filter, page, limit: PAGE_SIZE }
                )
            );
        } catch {
            setData(EMPTY);
        } finally {
            setLoading(false);
        }
    }, [role, id, filter, page]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    const setFilter = useCallback((next: MyRequestsFilter) => {
        setFilterState(next);
        setPage(1);
    }, []);

    return { data, loading, filter, setFilter, page, setPage, pageSize: PAGE_SIZE, refresh };
};
