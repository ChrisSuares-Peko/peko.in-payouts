import { useCallback, useMemo, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    deleteKybDocument,
    getKybForm,
    getKybStatus,
    saveKybStep,
    submitKyb,
    uploadKybDocument,
} from '../api';
import type { KybFieldValues, KybForm, KybStatus, KybStepKey } from '../types/kybTypes';

export const useKybOnboarding = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [status, setStatus] = useState<KybStatus | null>(null);
    const [statusLoading, setStatusLoading] = useState(true);
    const [statusFailed, setStatusFailed] = useState(false);
    const [form, setForm] = useState<KybForm | null>(null);
    const [formLoading, setFormLoading] = useState(false);
    const [formFailed, setFormFailed] = useState(false);
    const [busyKey, setBusyKey] = useState<string | null>(null);

    const base = useMemo(() => ({ userId: id, userType: role }), [id, role]);

    const fetchStatus = useCallback(async () => {
        setStatusLoading(true);
        setStatusFailed(false);
        const response = await getKybStatus(base);
        if (response) {
            setStatus(response);
        } else {
            setStatusFailed(true);
        }
        setStatusLoading(false);
    }, [base]);

    const fetchForm = useCallback(async () => {
        setFormLoading(true);
        setFormFailed(false);
        const response = await getKybForm(base);
        if (response) {
            setForm(response);
        } else {
            setFormFailed(true);
        }
        setFormLoading(false);
    }, [base]);

    const runTask = useCallback(
        async (key: string, task: () => Promise<KybStatus | false>, successMessage?: string) => {
            setBusyKey(key);
            let response: KybStatus | false = false;
            try {
                response = await task();
            } finally {
                setBusyKey(null);
            }
            if (response) {
                setStatus(response);
                if (successMessage) {
                    dispatch(showToast({ variant: 'success', description: successMessage }));
                }
            }
            return response;
        },
        [dispatch]
    );

    const saveStep = useCallback(
        (step: KybStepKey, values: KybFieldValues) =>
            runTask(`step:${step}`, () => saveKybStep({ ...base, step, values })),
        [base, runTask]
    );

    const uploadDocument = useCallback(
        (documentName: string, file: File) =>
            runTask(
                `upload:${documentName}`,
                () => uploadKybDocument({ ...base, documentName, file }),
                'Document uploaded'
            ),
        [base, runTask]
    );

    const removeDocument = useCallback(
        (documentName: string) =>
            runTask(
                `remove:${documentName}`,
                () => deleteKybDocument({ ...base, documentName }),
                'Document removed'
            ),
        [base, runTask]
    );

    const submit = useCallback(
        (documentDetails: KybFieldValues) =>
            runTask(
                'submit',
                () => submitKyb({ ...base, documentDetails }),
                'Onboarding submitted. Verification is in progress.'
            ),
        [base, runTask]
    );

    return {
        status,
        statusLoading,
        statusFailed,
        form,
        formLoading,
        formFailed,
        busyKey,
        fetchStatus,
        fetchForm,
        saveStep,
        uploadDocument,
        removeDocument,
        submit,
    };
};

export type KybOnboardingController = ReturnType<typeof useKybOnboarding>;
