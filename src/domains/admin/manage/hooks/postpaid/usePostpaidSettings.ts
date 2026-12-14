import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidSettings } from '../../api/postpaid/settings';
import { PostpaidSettings } from '../../types/postpaid/settings';

const usePostpaidSettings = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [settings, setSettings] = useState<PostpaidSettings | null>(null);
    const [pendingApprovalId, setPendingApprovalId] = useState<string | null>(null);

    const getData = useCallback(async () => {
        setIsLoading(true);
        const res = await getPostpaidSettings(role, id);
        if (res) {
            setSettings(res.settings);
            setPendingApprovalId(res.pendingApprovalId);
            setLoadFailed(false);
        } else {
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id]);

    useEffect(() => {
        getData();
    }, [getData]);

    return { settings, pendingApprovalId, isLoading, loadFailed, refetch: getData };
};

export default usePostpaidSettings;
