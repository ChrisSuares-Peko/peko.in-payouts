import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidApplication } from '../api/postpaidApi';
import { PostpaidApplication } from '../types';

type Options = {
    refetchOnFocus?: boolean;
};

const usePostpaidApplication = ({ refetchOnFocus = false }: Options = {}) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [application, setApplication] = useState<PostpaidApplication | null>(null);

    const getData = useCallback(async () => {
        const res = await getPostpaidApplication({ userType: role, userId: id });
        if (res) {
            setApplication(res.application);
            setLoadFailed(false);
        } else {
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id]);

    useEffect(() => {
        getData();
    }, [getData]);

    useEffect(() => {
        if (!refetchOnFocus) return undefined;
        window.addEventListener('focus', getData);
        return () => window.removeEventListener('focus', getData);
    }, [refetchOnFocus, getData]);

    return { application, setApplication, isLoading, loadFailed, refetch: getData };
};

export default usePostpaidApplication;
