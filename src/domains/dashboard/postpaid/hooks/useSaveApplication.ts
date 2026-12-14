import { useCallback, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { refreshPostpaidSummary } from './usePostpaidSummary';
import { savePostpaidApplication } from '../api/postpaidApi';
import { PostpaidApplication } from '../types';

type Props = {
    onSaved?: (application: PostpaidApplication, submitted: boolean) => void;
};

const NO_ERRORS = { fieldErrors: {}, documentErrors: {} };

const useSaveApplication = ({ onSaved }: Props = {}) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isSaving, setIsSaving] = useState(false);
    const [errors, setErrors] = useState<{
        fieldErrors: Record<string, string>;
        documentErrors: Record<string, string>;
    }>(NO_ERRORS);

    const save = useCallback(
        async (answers: Record<string, unknown>, submit: boolean) => {
            setIsSaving(true);
            const outcome = await savePostpaidApplication(
                { userType: role, userId: id },
                { answers, submit }
            );
            setIsSaving(false);
            if (!outcome) return false;
            if (!outcome.ok) {
                setErrors({
                    fieldErrors: outcome.fieldErrors,
                    documentErrors: outcome.documentErrors,
                });
                return false;
            }
            setErrors(NO_ERRORS);
            if (submit)
                dispatch(
                    showToast({
                        variant: 'success',
                        description:
                            'Your application has been submitted. We will email you at every update.',
                    })
                );
            onSaved?.(outcome.application, submit);
            refreshPostpaidSummary();
            return outcome.application;
        },
        [dispatch, role, id, onSaved]
    );

    const clearErrors = useCallback(() => setErrors(NO_ERRORS), []);

    return {
        save,
        isSaving,
        fieldErrors: errors.fieldErrors,
        documentErrors: errors.documentErrors,
        clearErrors,
    };
};

export default useSaveApplication;
