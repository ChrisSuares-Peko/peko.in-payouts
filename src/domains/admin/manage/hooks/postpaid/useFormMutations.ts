import { useCallback, useState } from 'react';

import { FormDefinition } from '@components/molecular/postpaidForm/types';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { createForm, getFormTemplate, publishForm, updateForm } from '../../api/postpaid/forms';

const BLANK_DEFINITION: FormDefinition = {
    fields: [],
    requiredDocuments: [],
    layout: {
        sections: [{ key: 'company', step: 'business', title: 'Company' }],
        reviewGroups: [],
        uploadRules: { accept: ['.pdf', '.jpg', '.jpeg', '.png'], maxSizeMb: 20 },
    },
};

const useFormMutations = () => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isCreating, setIsCreating] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);

    const toast = useCallback(
        (description: string) => dispatch(showToast({ variant: 'success', description })),
        [dispatch]
    );

    const create = useCallback(
        async (name: string, fromTemplate: boolean) => {
            setIsCreating(true);
            let definition: FormDefinition = BLANK_DEFINITION;
            if (fromTemplate) {
                const template = await getFormTemplate(role, id);
                if (!template) {
                    setIsCreating(false);
                    return false;
                }
                definition = {
                    fields: template.fields,
                    requiredDocuments: template.requiredDocuments,
                    layout: template.layout,
                };
            }
            const created = await createForm(role, id, { name, ...definition });
            setIsCreating(false);
            if (created) toast(`Form "${created.name}" created as draft v${created.version}.`);
            return created;
        },
        [role, id, toast]
    );

    const saveDefinition = useCallback(
        async (formId: string, definition: FormDefinition) => {
            setIsSaving(true);
            const saved = await updateForm(role, id, formId, definition);
            setIsSaving(false);
            if (saved) toast('Draft saved.');
            return Boolean(saved);
        },
        [role, id, toast]
    );

    const publish = useCallback(
        async (formId: string) => {
            setIsPublishing(true);
            const res = await publishForm(role, id, formId);
            setIsPublishing(false);
            if (res) toast(`Publish request #${res.approvalId} sent for approval.`);
            return Boolean(res);
        },
        [role, id, toast]
    );

    return { create, saveDefinition, publish, isCreating, isSaving, isPublishing };
};

export default useFormMutations;
