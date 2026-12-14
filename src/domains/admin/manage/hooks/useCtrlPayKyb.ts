import { useCallback, useEffect, useRef, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getCtrlPayKybList, getCtrlPayKybSummary } from '../api/ctrlPayKyb';
import { CtrlPayKybListPayload, CtrlPayKybRow, CtrlPayKybSummary } from '../types/ctrlPayKyb';

const useCtrlPayKyb = ({ page, itemsPerPage, searchText, status }: CtrlPayKybListPayload) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [count, setCount] = useState(0);
    const [tableData, setTableData] = useState<CtrlPayKybRow[]>([]);
    const [summary, setSummary] = useState<CtrlPayKybSummary | null>(null);
    const [isSummaryLoading, setIsSummaryLoading] = useState(true);
    const latestRequest = useRef(0);

    const getData = useCallback(
        async (silent = false) => {
            latestRequest.current += 1;
            const request = latestRequest.current;
            if (!silent) setIsLoading(true);
            const res = await getCtrlPayKybList({
                userId: id,
                userType: role,
                page,
                itemsPerPage,
                searchText,
                status,
            });
            if (request !== latestRequest.current) return;
            if (res) {
                setTableData(res.rows);
                setCount(res.recordsTotal);
            }
            setIsLoading(false);
        },
        [id, role, page, itemsPerPage, searchText, status]
    );

    const getSummary = useCallback(async () => {
        setIsSummaryLoading(true);
        const res = await getCtrlPayKybSummary(role, id);
        if (res) setSummary(res);
        setIsSummaryLoading(false);
    }, [role, id]);

    const refetch = useCallback(() => getData(true), [getData]);

    useEffect(() => {
        getData();
    }, [getData]);

    useEffect(() => {
        getSummary();
    }, [getSummary]);

    return { isLoading, tableData, count, summary, isSummaryLoading, refetch };
};

export default useCtrlPayKyb;
