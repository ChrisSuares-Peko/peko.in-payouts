import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getFormUsage } from '../../api/postpaid/forms';
import { FormFieldUsage } from '../../types/postpaid/forms';

export type UsageByField = Map<string, FormFieldUsage['engines']>;

const useFormUsage = (formId: string | null) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [usage, setUsage] = useState<UsageByField>(new Map());

    useEffect(() => {
        if (!formId) return undefined;
        let active = true;
        getFormUsage(role, id, formId).then(res => {
            if (!active) return;
            setUsage(new Map((res || []).map(entry => [entry.fieldKey, entry.engines])));
        });
        return () => {
            active = false;
        };
    }, [role, id, formId]);

    return usage;
};

export default useFormUsage;
