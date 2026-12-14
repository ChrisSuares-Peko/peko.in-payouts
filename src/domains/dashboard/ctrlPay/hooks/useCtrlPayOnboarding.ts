import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { useCtrlPayResource } from './useCtrlPayResource';
import { CtrlPayRequestError, attemptsRemainingOf, failureMessage } from '../api/errors';
import * as onboardingApi from '../api/onboardingApi';
import { BusinessAddress, OnboardingConsent, OvdType } from '../types/onboarding';
import { CTRLPAY_SIGN_IN_REQUIRED_EVENT } from '../utils/constants';
import {
    DOCUMENT_URL_LIFETIME_MS,
    ONBOARDING_POLL_INTERVAL_MS,
    base64ToBlob,
    documentFileProblem,
    readFileAsBase64,
    resolveOnboardingScreen,
    shouldPollStatus,
} from '../utils/onboarding';
import { redirectTo } from '../utils/redirect';

const DOCUMENT_FALLBACK_MESSAGES = {
    searchLimit: 'The PAN search limit was reached. Upload your documents to continue.',
    attemptsExhausted: 'No code attempts left. Upload your documents to continue.',
};

export const useCtrlPayOnboarding = () => {
    const dispatch = useAppDispatch();
    const {
        data: status,
        isLoading,
        refresh,
    } = useCtrlPayResource(onboardingApi.getOnboardingStatus);
    const [isSaving, setIsSaving] = useState(false);
    const [checkedAt, setCheckedAt] = useState<string | null>(null);
    const [phoneOtpAttemptsLeft, setPhoneOtpAttemptsLeft] = useState<number | null>(null);
    const polling = Boolean(status && shouldPollStatus(status));

    useEffect(() => {
        if (status) setCheckedAt(new Date().toISOString());
    }, [status]);

    useEffect(() => {
        if (!polling) return undefined;
        const timer = window.setInterval(() => {
            refresh();
        }, ONBOARDING_POLL_INTERVAL_MS);
        return () => window.clearInterval(timer);
    }, [polling, refresh]);

    useEffect(() => {
        const handleSignInRequired = () => {
            refresh();
        };
        window.addEventListener(CTRLPAY_SIGN_IN_REQUIRED_EVENT, handleSignInRequired);
        return () =>
            window.removeEventListener(CTRLPAY_SIGN_IN_REQUIRED_EVENT, handleSignInRequired);
    }, [refresh]);

    useEffect(() => {
        const handlePageShow = (event: PageTransitionEvent) => {
            if (!event.persisted) return;
            setIsSaving(false);
            refresh();
        };
        window.addEventListener('pageshow', handlePageShow);
        return () => window.removeEventListener('pageshow', handlePageShow);
    }, [refresh]);

    const notify = useCallback(
        (variant: 'success' | 'info', description: string) => {
            dispatch(showToast({ variant, description }));
        },
        [dispatch]
    );

    const perform = useCallback(
        async (action: () => Promise<unknown>, successMessage?: string): Promise<boolean> => {
            setIsSaving(true);
            try {
                await action();
                if (successMessage) notify('success', successMessage);
                return true;
            } catch (error) {
                const message = failureMessage(error);
                if (message) dispatch(showToast({ variant: 'error', description: message }));
                return false;
            } finally {
                await refresh();
                setIsSaving(false);
            }
        },
        [dispatch, notify, refresh]
    );

    const actions = {
        signIn: async (): Promise<boolean> => {
            setIsSaving(true);
            try {
                const { authorizeUrl } = await onboardingApi.startCtrlPaySignIn();
                redirectTo(authorizeUrl);
                return true;
            } catch (error) {
                const message = failureMessage(error);
                if (message) dispatch(showToast({ variant: 'error', description: message }));
                setIsSaving(false);
                return false;
            }
        },
        disconnect: () => perform(() => onboardingApi.disconnectCtrlPay()),
        verifyPan: (
            pan: string,
            mobile: string,
            consent: OnboardingConsent | null,
            recordConsent: boolean
        ) =>
            perform(async () => {
                if (recordConsent) {
                    if (!consent)
                        throw new CtrlPayRequestError('The consent text is still loading.');
                    await onboardingApi.recordConsent(consent.masterName);
                }
                const result = await onboardingApi.searchPan(pan, mobile);
                if (result.searchLimitReached)
                    notify('info', DOCUMENT_FALLBACK_MESSAGES.searchLimit);
            }),
        sendCkycOtp: () =>
            perform(
                () => onboardingApi.sendCkycOtp(),
                'We sent a 6-digit code to the mobile number on your KYC record.'
            ),
        resendCkycOtp: () =>
            perform(async () => {
                const result = await onboardingApi.resendCkycOtp();
                if (result.attemptsExhausted)
                    notify('info', DOCUMENT_FALLBACK_MESSAGES.attemptsExhausted);
                else notify('success', 'A new code has been sent.');
            }),
        submitConstitution: (constitutionCode: string) =>
            perform(() => onboardingApi.submitConstitution(constitutionCode)),
        verifyCkycOtp: (otp: string) =>
            perform(async () => {
                const result = await onboardingApi.verifyCkycOtp(otp);
                if (result.attemptsExhausted)
                    notify('info', DOCUMENT_FALLBACK_MESSAGES.attemptsExhausted);
            }),
        uploadDocument: (fileName: string, file: File, ovdType?: OvdType) =>
            perform(async () => {
                const problem = documentFileProblem(file, fileName);
                if (problem) throw new CtrlPayRequestError(problem);
                await onboardingApi.uploadDocument({
                    fileName,
                    contentType: file.type,
                    data: await readFileAsBase64(file),
                    originalName: file.name,
                    ...(ovdType ? { ovdType } : {}),
                });
            }, 'Uploaded. CTRLPay takes a minute or two to register a new file.'),
        withdrawDocument: (fileName: string) =>
            perform(() => onboardingApi.withdrawDocument(fileName), 'Document removed.'),
        viewDocument: async (fileName: string): Promise<void> => {
            const viewer = window.open('', '_blank');
            try {
                const { contentType, data } = await onboardingApi.getDocumentFile(fileName);
                const url = URL.createObjectURL(base64ToBlob(data, contentType));
                window.setTimeout(() => URL.revokeObjectURL(url), DOCUMENT_URL_LIFETIME_MS);
                if (viewer) {
                    viewer.opener = null;
                    viewer.location.replace(url);
                } else {
                    window.open(url, '_blank', 'noopener,noreferrer');
                }
            } catch (error) {
                viewer?.close();
                const message = failureMessage(error);
                if (message) dispatch(showToast({ variant: 'error', description: message }));
            }
        },
        submitApplication: (address: BusinessAddress) =>
            perform(
                () => onboardingApi.submitApplication(address),
                'Application submitted for verification.'
            ),
        sendPhoneOtp: () =>
            perform(async () => {
                await onboardingApi.sendPhoneOtp();
                setPhoneOtpAttemptsLeft(null);
            }, 'We sent a 6-digit code to the mobile number you gave.'),
        verifyPhoneOtp: (otp: string) =>
            perform(async () => {
                try {
                    await onboardingApi.verifyPhoneOtp(otp);
                    setPhoneOtpAttemptsLeft(null);
                } catch (error) {
                    const attemptsLeft = attemptsRemainingOf(error);
                    if (attemptsLeft !== null) setPhoneOtpAttemptsLeft(attemptsLeft);
                    throw error;
                }
            }, 'Mobile number verified.'),
        enterDashboard: () => perform(() => onboardingApi.enterDashboard()),
        acceptWalletInvite: () =>
            perform(
                () => onboardingApi.acceptWalletInvite(),
                'You have joined the wallet. Bind your phone in the CTRLPay app to start paying.'
            ),
        declineWalletInvite: () =>
            perform(
                () => onboardingApi.declineWalletInvite(),
                'Invitation declined. You can carry on with your own wallet.'
            ),
    };

    return {
        status,
        screen: status ? resolveOnboardingScreen(status) : null,
        isLoading,
        isSaving,
        checkedAt,
        phoneOtpAttemptsLeft,
        reload: refresh,
        actions,
    };
};

export type CtrlPayOnboarding = ReturnType<typeof useCtrlPayOnboarding>;
