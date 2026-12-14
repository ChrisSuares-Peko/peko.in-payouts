import { expectShape, isChecklist, isConsentCheck, isOnboardingStatus } from './contracts';
import { ctrlPayDelete, ctrlPayGet, ctrlPayPost } from './http';
import {
    BusinessAddress,
    CkycOtpResult,
    ConsentCheck,
    CtrlPayApplicationStatus,
    DocumentUploadPayload,
    OnboardingChecklist,
    OnboardingConsent,
    OnboardingStatus,
    PanSearchResult,
    PhoneOtpResult,
} from '../types/onboarding';

type StatusResult = { status: CtrlPayApplicationStatus };

export const getOnboardingStatus = (): Promise<OnboardingStatus> =>
    ctrlPayGet('status').then(expectShape<OnboardingStatus>(isOnboardingStatus));

export const startCtrlPaySignIn = (): Promise<{ authorizeUrl: string }> =>
    ctrlPayPost('auth/start');

export const completeCtrlPaySignIn = (
    code: string,
    state: string
): Promise<{ connected: boolean }> => ctrlPayPost('auth/callback', { code, state });

export const disconnectCtrlPay = (): Promise<{ connected: boolean }> =>
    ctrlPayPost('auth/disconnect');

export const getConsent = (): Promise<OnboardingConsent> => ctrlPayGet('onboarding/consent');

export const checkConsent = (): Promise<ConsentCheck> =>
    ctrlPayGet('onboarding/consent/check').then(expectShape<ConsentCheck>(isConsentCheck));

export const recordConsent = (consentMasterName: string): Promise<{ recorded: boolean }> =>
    ctrlPayPost('onboarding/consent', { consentMasterName });

export const searchPan = (pan: string, mobile: string): Promise<PanSearchResult> =>
    ctrlPayPost('onboarding/pan-search', { pan, mobile });

export const submitConstitution = (constitutionCode: string): Promise<StatusResult> =>
    ctrlPayPost('onboarding/constitution', { constitutionCode });

export const sendCkycOtp = (): Promise<StatusResult> => ctrlPayPost('onboarding/ckyc-otp');

export const resendCkycOtp = (): Promise<CkycOtpResult> =>
    ctrlPayPost('onboarding/ckyc-otp/resend');

export const verifyCkycOtp = (otp: string): Promise<CkycOtpResult> =>
    ctrlPayPost('onboarding/ckyc-otp/verify', { otp });

export const getDocuments = (): Promise<OnboardingChecklist> =>
    ctrlPayGet('onboarding/documents').then(expectShape<OnboardingChecklist>(isChecklist));

export const uploadDocument = (payload: DocumentUploadPayload): Promise<{ fileName: string }> =>
    ctrlPayPost('onboarding/documents', payload);

export const withdrawDocument = (fileName: string): Promise<{ fileName: string }> =>
    ctrlPayDelete(`onboarding/documents/${encodeURIComponent(fileName)}`);

export const getDocumentFile = (
    fileName: string
): Promise<{ fileName: string; contentType: string; data: string }> =>
    ctrlPayGet(`onboarding/documents/${encodeURIComponent(fileName)}/view`);

export const submitApplication = (address: BusinessAddress): Promise<StatusResult> =>
    ctrlPayPost('onboarding/submit', address);

export const sendPhoneOtp = (): Promise<PhoneOtpResult> => ctrlPayPost('onboarding/phone-otp');

export const verifyPhoneOtp = (otp: string): Promise<StatusResult> =>
    ctrlPayPost('onboarding/phone-otp/verify', { otp });

export const enterDashboard = (): Promise<{ dashboardEntered: boolean }> =>
    ctrlPayPost('onboarding/enter-dashboard');

export const acceptWalletInvite = (): Promise<StatusResult> =>
    ctrlPayPost('onboarding/wallet-invite/accept');

export const declineWalletInvite = (): Promise<{ declined: boolean }> =>
    ctrlPayPost('onboarding/wallet-invite/decline');
