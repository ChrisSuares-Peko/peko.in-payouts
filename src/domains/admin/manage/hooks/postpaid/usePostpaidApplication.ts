import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getApplication } from '../../api/postpaid/applications';
import { PostpaidApplicationDetail } from '../../types/postpaid/applications';

const usePostpaidApplication = (applicationId: string | null) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [detail, setDetail] = useState<PostpaidApplicationDetail | null>(null);

    const getData = useCallback(async () => {
        if (!applicationId) {
            setDetail(null);
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        const res = await getApplication(role, id, applicationId);
        if (res) {
            setDetail(res);
            setLoadFailed(false);
        } else {
            setDetail(null);
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id, applicationId]);

    useEffect(() => {
        getData();
    }, [getData]);

    return { detail, isLoading, loadFailed, refetch: getData };
};

export default usePostpaidApplication;
