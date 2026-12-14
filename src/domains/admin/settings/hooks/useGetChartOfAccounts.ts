import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { checkChartOfAccountStatus, getAllChartofAccounts } from '../api/chartOfAccount';
import { getChartOfAccounts } from '../types/chartofAccount';

const useGetChartOfAccounts = (payload: getChartOfAccounts) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [refresh, setRefresh] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState(true);
    const [count, setCount] = useState<number>(1);
    const [tableData, setTableData] = useState<any[]>();

    const getDataFromApi = useCallback(async () => {
        setIsLoading(true);
        const data = await getAllChartofAccounts({
            userId: id,
            userType: role,
            ...payload,
        });
        if (data) {
            setTableData(data.data);
            setCount(data.recordsTotal);
        }
        setRefresh(false);
        setIsLoading(false);
    }, [id, role, payload]);

    useEffect(() => {
        getDataFromApi();
    }, [getDataFromApi, refresh]);

    const checkStatus = useCallback(
        async (accountId: number) => {
            const resp = await checkChartOfAccountStatus({
                userId: id,
                userType: role,
                id: accountId,
            });
            if (!resp) return { success: false as const };
            return {
                success: true as const,
                message: resp.message,
                syncStatus: resp.data?.syncStatus,
            };
        },
        [id, role]
    );

    return {
        isLoading,
        tableData,
        count,
        setRefresh,
        checkStatus,
    };
};

export default useGetChartOfAccounts;
