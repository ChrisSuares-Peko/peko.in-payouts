import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getLinkableFields } from '../../api/postpaid/ruleEngines';
import { LinkableField, LinkableFieldsResponse } from '../../types/postpaid/ruleEngines';

const useLinkableFields = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [form, setForm] = useState<LinkableFieldsResponse['form']>(null);
    const [fields, setFields] = useState<LinkableField[]>([]);

    const getData = useCallback(async () => {
        setIsLoading(true);
        const res = await getLinkableFields(role, id);
        if (res) {
            setForm(res.form);
            setFields(res.fields);
        } else {
            setForm(null);
            setFields([]);
        }
        setIsLoading(false);
    }, [role, id]);

    useEffect(() => {
        getData();
    }, [getData]);

    return { form, fields, isLoading, refetch: getData };
};

export default useLinkableFields;
