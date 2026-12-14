import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidForm } from '../api/postpaidApi';
import { ApplicationForm, PostpaidPublicSettings } from '../types';

const usePostpaidForm = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [form, setForm] = useState<ApplicationForm | null>(null);
    const [settings, setSettings] = useState<PostpaidPublicSettings | null>(null);

    const getData = useCallback(async () => {
        const res = await getPostpaidForm({ userType: role, userId: id });
        if (res) {
            setForm(res.form);
            setSettings(res.settings);
            setLoadFailed(false);
        } else {
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id]);

    useEffect(() => {
        getData();
    }, [getData]);

    return { form, settings, isLoading, loadFailed, refetch: getData };
};

export default usePostpaidForm;
