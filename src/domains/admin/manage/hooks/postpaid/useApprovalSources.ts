import { useEffect, useState } from 'react';

import { FormDefinition } from '@components/molecular/postpaidForm/types';
import { useAppSelector } from '@src/hooks/store';

import { getForm, getForms } from '../../api/postpaid/forms';
import { getRuleEngine } from '../../api/postpaid/ruleEngines';
import { RuleEngineConfig } from '../../types/postpaid/ruleEngines';
import { definitionOf } from '../../utils/postpaid/formBuilder';

type EngineSource = { config: RuleEngineConfig | null; version: number | null; isLoading: boolean };

export const useActiveEngineConfig = (engineId: string | null): EngineSource => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [source, setSource] = useState<EngineSource>({
        config: null,
        version: null,
        isLoading: Boolean(engineId),
    });

    useEffect(() => {
        if (!engineId) return undefined;
        let active = true;
        setSource({ config: null, version: null, isLoading: true });
        getRuleEngine(role, id, engineId).then(res => {
            if (!active) return;
            setSource({
                config: res ? res.ruleEngine.config : null,
                version: res ? res.ruleEngine.version : null,
                isLoading: false,
            });
        });
        return () => {
            active = false;
        };
    }, [role, id, engineId]);

    return source;
};

type FormSource = { definition: FormDefinition | null; version: number | null; isLoading: boolean };

export const useActiveFormDefinition = (enabled: boolean): FormSource => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [source, setSource] = useState<FormSource>({
        definition: null,
        version: null,
        isLoading: enabled,
    });

    useEffect(() => {
        if (!enabled) return undefined;
        let active = true;
        setSource({ definition: null, version: null, isLoading: true });
        const load = async () => {
            const list = await getForms({
                userType: role,
                userId: id,
                status: 'active',
                page: 1,
                itemsPerPage: 1,
            });
            const row = list ? list.data[0] : null;
            const detail = row ? await getForm(role, id, row.id) : false;
            if (!active) return;
            setSource({
                definition: detail ? definitionOf(detail.form) : null,
                version: detail ? detail.form.version : null,
                isLoading: false,
            });
        };
        load();
        return () => {
            active = false;
        };
    }, [role, id, enabled]);

    return source;
};
