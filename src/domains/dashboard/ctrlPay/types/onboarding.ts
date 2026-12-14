export type KnownApplicationStatus =
    | 'EMAIL_ID_VERIFIED'
    | 'CONSENT_RECORDED'
    | 'VERIFY_PHONE'
    | 'CKYC_INITIATED'
    | 'CKYC_PENDING_OTP_SENT'
    | 'CKYC_PENDING_INVALID_OTP'
    | 'CKYC_OTP_EXPIRED'
    | 'CKYC_BULK_PENDING'
    | 'CONSTITUTION_TYPE_PENDING'
    | 'DUPLICATE_PAN'
    | 'DOCUMENT_ANALYSIS_PENDING'
    | 'DOCUMENT_VERIFICATION_PENDING'
    | 'OSV_PENDING'
    | 'NEW_DEVICE_DETECTED'
    | 'NEW_DEVICE_PLEASE_INITIATE_BINDING'
    | 'INITIAL_DEVICE_BINDING'
    | 'WALLET_CREATED'
    | 'SOFT_REJECT'
    | 'ACCOUNT_BLOCKED'
    | 'USER_BLOCKED';

export type CtrlPayApplicationStatus = KnownApplicationStatus | (string & {});

export type OnboardingScreen =
    | 'landing'
    | 'pan'
    | 'constitution'
    | 'ckycOtp'
    | 'documents'
    | 'review'
    | 'dashboard';

export type DocumentUploadStatus =
    | 'NOT_UPLOADED'
    | 'PROCESSING'
    | 'UPLOADED'
    | 'VERIFIED'
    | 'REJECTED';

export type OvdType = 'PASSPORT' | 'DRIVING_LICENSE' | 'VOTER_ID' | 'NREGA_JOB_CARD' | 'NPR_LETTER';

export interface OnboardingDocument {
    fileName: string;
    name: string;
    status: DocumentUploadStatus;
    remarks: string | null;
    required: boolean;
    uploadedFileName: string | null;
}

export interface OvdDocument extends OnboardingDocument {
    ovdType: OvdType | null;
}

export interface OnboardingChecklist {
    constitutionCode: string | null;
    constitutionDescription: string | null;
    requirement: 'all' | 'any';
    panCard: OnboardingDocument;
    entityDocuments: OnboardingDocument[];
    ovd: OvdDocument;
    ovdBack: OnboardingDocument;
    complete: boolean;
}

export interface ConstitutionChoice {
    code: string;
    description: string;
}

export interface CtrlPayApplication {
    status: CtrlPayApplicationStatus;
    customerName: string | null;
    constitutionCode: string | null;
    constitutionDescription: string | null;
    constitutionChoices?: ConstitutionChoice[];
    role?: string | null;
    pendingWalletInvite?: boolean;
}

export interface OnboardingStatus {
    connected: boolean;
    reconnectRequired: boolean;
    account: { email: string | null } | null;
    application: CtrlPayApplication | null;
    defaultMobile: string | null;
    walletLiveAt?: string | null;
    dashboardEntered?: boolean;
    vpa?: string | null;
    ckycResendsLeft?: number | null;
    phoneOtpSentAt?: string | null;
    verificationMobile?: string | null;
}

export interface OnboardingConsent {
    masterName: string;
    text: string;
    forceReConsent: boolean;
}

export interface BusinessAddress {
    address: string;
    pincode: string;
    googlePin: string;
}

export interface ConsentCheck {
    required: boolean;
    consent: Pick<OnboardingConsent, 'masterName' | 'text'> | null;
}

export interface PanSearchResult {
    status: CtrlPayApplicationStatus;
    searchLimitReached?: boolean;
}

export interface CkycOtpResult {
    status: CtrlPayApplicationStatus;
    resendsLeft?: number;
    attemptsExhausted?: boolean;
}

export interface PhoneOtpResult {
    sentAt: string;
    cooldownSeconds: number;
}

export interface DocumentUploadPayload {
    fileName: string;
    contentType: string;
    data: string;
    originalName: string;
    ovdType?: OvdType;
}
