import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getForms } from '../../api/postpaid/forms';
import { OnboardingFormRow, OnboardingFormsListPayload } from '../../types/postpaid/forms';

const usePostpaidForms = (filters: OnboardingFormsListPayload) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [count, setCount] = useState(0);
    const [tableData, setTableData] = useState<OnboardingFormRow[]>([]);

    const getData = useCallback(async () => {
        setIsLoading(true);
        const res = await getForms({ userId: id, userType: role, ...filters });
        if (res) {
            setTableData(res.data);
            setCount(res.recordsTotal);
        } else {
            setTableData([]);
            setCount(0);
        }
        setIsLoading(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, role, filters.page, filters.itemsPerPage, filters.status]);

    useEffect(() => {
        getData();
    }, [getData]);

    return { isLoading, tableData, count, refetch: getData };
};

export default usePostpaidForms;
