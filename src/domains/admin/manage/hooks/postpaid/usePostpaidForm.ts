import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getForm } from '../../api/postpaid/forms';
import { OnboardingFormDetail } from '../../types/postpaid/forms';

const usePostpaidForm = (formId: string | null) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const [detail, setDetail] = useState<OnboardingFormDetail | null>(null);
    const [pendingApprovalId, setPendingApprovalId] = useState<string | null>(null);

    const getData = useCallback(async () => {
        if (!formId) {
            setDetail(null);
            setPendingApprovalId(null);
            return;
        }
        setIsLoading(true);
        const res = await getForm(role, id, formId);
        if (res) {
            setDetail(res.form);
            setPendingApprovalId(res.pendingApprovalId);
            setLoadFailed(false);
        } else {
            setDetail(null);
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id, formId]);

    useEffect(() => {
        getData();
    }, [getData]);

    return { detail, pendingApprovalId, isLoading, loadFailed, refetch: getData };
};

export default usePostpaidForm;
