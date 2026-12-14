import { useCallback, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    createRuleEngine,
    getRuleEngineTemplate,
    publishRuleEngine,
    saveRuleEngineDraft,
    testRuleEngine,
} from '../../api/postpaid/ruleEngines';
import {
    RuleEngineAnswers,
    RuleEngineFormValues,
    TestSource,
} from '../../types/postpaid/ruleEngines';
import { toRuleEngineConfig } from '../../utils/postpaid/ruleEngineForm';

const useRuleEngineMutations = () => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isCreating, setIsCreating] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);
    const [isTesting, setIsTesting] = useState(false);

    const toast = useCallback(
        (description: string) => dispatch(showToast({ variant: 'success', description })),
        [dispatch]
    );

    const create = useCallback(
        async (name: string, category: string, fromTemplate: boolean) => {
            setIsCreating(true);
            let draftConfig;
            if (fromTemplate) {
                const template = await getRuleEngineTemplate(role, id);
                if (!template) {
                    setIsCreating(false);
                    return false;
                }
                draftConfig = template;
            }
            const created = await createRuleEngine(role, id, {
                name,
                category: category || null,
                ...(draftConfig ? { draftConfig } : {}),
            });
            setIsCreating(false);
            if (created) toast(`Rule engine "${created.name}" created as a draft.`);
            return created;
        },
        [role, id, toast]
    );

    const saveDraft = useCallback(
        async (ruleEngineId: string, values: RuleEngineFormValues) => {
            setIsSaving(true);
            const saved = await saveRuleEngineDraft(
                role,
                id,
                ruleEngineId,
                toRuleEngineConfig(values)
            );
            setIsSaving(false);
            if (saved) toast('Draft saved.');
            return Boolean(saved);
        },
        [role, id, toast]
    );

    const publish = useCallback(
        async (ruleEngineId: string, makeDefault: boolean) => {
            setIsPublishing(true);
            const res = await publishRuleEngine(role, id, ruleEngineId, makeDefault);
            setIsPublishing(false);
            if (res) toast(`Publish request #${res.approvalId} sent for approval.`);
            return Boolean(res);
        },
        [role, id, toast]
    );

    const runTest = useCallback(
        async (ruleEngineId: string, answers: RuleEngineAnswers, source: TestSource) => {
            setIsTesting(true);
            const res = await testRuleEngine(role, id, ruleEngineId, answers, source);
            setIsTesting(false);
            return res ? res.result : false;
        },
        [role, id]
    );

    return { create, saveDraft, publish, runTest, isCreating, isSaving, isPublishing, isTesting };
};

export default useRuleEngineMutations;
