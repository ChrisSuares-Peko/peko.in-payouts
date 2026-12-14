import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import useFileDownloader from '@src/hooks/useFileDownloader';
import { showToast } from '@src/slices/apiSlice';

import {
    downloadPaymentLinksKybDocument,
    getPaymentLinksKybApplication,
    retryPaymentLinksKybVendorEmail,
    updatePaymentLinksKybApplication,
} from '../../api/paymentLinksKyb';
import {
    PaymentLinksKybCredentialValues,
    PaymentLinksKybDecision,
    PaymentLinksKybDetail,
    PaymentLinksKybDocument,
    PaymentLinksKybMutationResult,
} from '../../types/paymentLinksKyb';

export type KybDocumentAction = 'view' | 'download';

interface Options {
    credentialId: number | null;
    open: boolean;
    onChanged: () => void;
}

const usePaymentLinksKybApplication = ({ credentialId, open, onChanged }: Options) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const user = useMemo(() => ({ userId: id, userType: role }), [id, role]);
    const { handleDownload } = useFileDownloader();

    const [loaded, setLoaded] = useState<PaymentLinksKybDetail | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const [busyKey, setBusyKey] = useState<string | null>(null);
    const latestRequest = useRef(0);

    const application = loaded && loaded.credentialId === credentialId ? loaded : null;

    const load = useCallback(async () => {
        latestRequest.current += 1;
        const requestId = latestRequest.current;
        if (!open || credentialId === null) {
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        setLoadFailed(false);
        const response = await getPaymentLinksKybApplication(user, credentialId);
        if (requestId !== latestRequest.current) return;
        if (response) {
            setLoaded(response);
        } else {
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [user, credentialId, open]);

    useEffect(() => {
        load();
    }, [load]);

    const runMutation = async (
        key: string,
        request: () => Promise<PaymentLinksKybMutationResult | false>
    ) => {
        setBusyKey(key);
        let result: PaymentLinksKybMutationResult | false = false;
        try {
            result = await request();
        } finally {
            setBusyKey(null);
        }
        if (result) {
            setLoaded(result.application);
            onChanged();
        }
        return result;
    };

    const decide = async (status: PaymentLinksKybDecision, rejectionReason: string) => {
        if (!application) return false;
        const { credentialId: applicationId } = application;
        const result = await runMutation('decision', () =>
            updatePaymentLinksKybApplication(
                user,
                applicationId,
                status === 'REJECTED' ? { status, rejectionReason } : { status }
            )
        );
        if (!result) return false;
        dispatch(
            showToast(
                result.vendorEmailError
                    ? {
                          variant: 'warning',
                          description: `${result.message}. ${result.vendorEmailError}`,
                      }
                    : { variant: 'success', description: result.message }
            )
        );
        return true;
    };

    const saveCredentials = async (values: PaymentLinksKybCredentialValues) => {
        if (!application) return false;
        const { credentialId: applicationId } = application;
        const result = await runMutation('credentials', () =>
            updatePaymentLinksKybApplication(user, applicationId, values)
        );
        if (!result) return false;
        dispatch(
            showToast({ variant: 'success', description: 'The API keys were verified and saved' })
        );
        return true;
    };

    const retryVendorEmail = async () => {
        if (!application) return false;
        const { credentialId: applicationId } = application;
        const result = await runMutation('vendorEmail', () =>
            retryPaymentLinksKybVendorEmail(user, applicationId)
        );
        if (!result) return false;
        dispatch(
            showToast(
                result.vendorEmailError
                    ? {
                          variant: 'error',
                          description: `${result.message}. ${result.vendorEmailError}`,
                      }
                    : { variant: 'success', description: result.message }
            )
        );
        return !result.vendorEmailError;
    };

    const openDocument = async (
        kybDocument: PaymentLinksKybDocument,
        action: KybDocumentAction
    ) => {
        if (!application || !kybDocument.uploaded) return;
        const { credentialId: applicationId, kybReference } = application;
        const { documentType } = kybDocument.uploaded;
        setBusyKey(`${action}:${kybDocument.documentName}`);
        let file: Blob | false = false;
        try {
            file = await downloadPaymentLinksKybDocument(
                user,
                applicationId,
                kybDocument.documentName
            );
        } finally {
            setBusyKey(null);
        }
        if (!file) return;
        if (action === 'download') {
            handleDownload(
                file,
                `${kybReference || applicationId}_${kybDocument.documentName}`,
                documentType as Parameters<typeof handleDownload>[2]
            );
            return;
        }
        const url = URL.createObjectURL(file);
        window.open(url, '_blank', 'noopener,noreferrer');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    };

    return {
        application,
        isLoading,
        loadFailed,
        busyKey,
        reload: load,
        decide,
        saveCredentials,
        retryVendorEmail,
        openDocument,
    };
};

export type PaymentLinksKybApplicationController = ReturnType<typeof usePaymentLinksKybApplication>;

export default usePaymentLinksKybApplication;
