import { PEOPLE_KYC_MAX_BYTES, peopleKycConfigFor } from './peopleKyc';
import {
    ConstitutionChoice,
    CtrlPayApplicationStatus,
    OnboardingChecklist,
    OnboardingDocument,
    OnboardingScreen,
    OnboardingStatus,
    OvdType,
} from '../types/onboarding';

export const ONBOARDING_POLL_INTERVAL_MS = 15000;

/** A document still uploading after this long is treated as stuck and the user is asked to re-upload. */
export const STUCK_UPLOAD_THRESHOLD_MS = 2 * 60 * 1000;

export const PHONE_OTP_COOLDOWN_SECONDS = 30;

export const MAX_DOCUMENT_MB = 5;

export const MAX_DOCUMENT_BYTES = MAX_DOCUMENT_MB * 1024 * 1024;

export const DOCUMENT_SIZE_MESSAGE = `CTRLPay accepts files up to ${MAX_DOCUMENT_MB} MB. Please upload a smaller file.`;

export const DOCUMENT_URL_LIFETIME_MS = 5 * 60 * 1000;

export const ACCEPTED_DOCUMENT_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/tiff'];

export const ACCEPTED_DOCUMENT_EXTENSIONS = '.pdf,.jpg,.jpeg,.png,.tif,.tiff';

export const OVD_TYPE_OPTIONS: { value: OvdType; label: string }[] = [
    { value: 'PASSPORT', label: 'Passport' },
    { value: 'DRIVING_LICENSE', label: 'Driving licence' },
    { value: 'VOTER_ID', label: 'Voter ID' },
    { value: 'NREGA_JOB_CARD', label: 'NREGA job card' },
    { value: 'NPR_LETTER', label: 'NPR letter' },
];

export const DOCUMENT_GUIDELINES = [
    'Each copy should be self-attested by the authorised signatory with the company stamp.',
    'Aadhaar copies must be masked, with only the last 4 digits visible.',
    'Scans must be clear and legible. Blurred or cropped documents are rejected.',
    `PDF, JPG, PNG or TIFF files, up to ${MAX_DOCUMENT_MB} MB each (CTRLPay's limit).`,
];

export const ONBOARDING_STEPS = ['Verify PAN', 'Documents'];

const PAN_STEP_STATUSES: CtrlPayApplicationStatus[] = [
    'EMAIL_ID_VERIFIED',
    'CONSENT_RECORDED',
    'VERIFY_PHONE',
];

const CKYC_OTP_STATUSES: CtrlPayApplicationStatus[] = [
    'CKYC_INITIATED',
    'CKYC_PENDING_OTP_SENT',
    'CKYC_PENDING_INVALID_OTP',
    'CKYC_OTP_EXPIRED',
];

export const DEVICE_BINDING_STATUSES: CtrlPayApplicationStatus[] = [
    'NEW_DEVICE_DETECTED',
    'NEW_DEVICE_PLEASE_INITIATE_BINDING',
    'INITIAL_DEVICE_BINDING',
];

const UNPOLLED_REVIEW_STATUSES: CtrlPayApplicationStatus[] = [
    'WALLET_CREATED',
    'DUPLICATE_PAN',
    'ACCOUNT_BLOCKED',
    'USER_BLOCKED',
];

export const constitutionChoicesOf = (status: OnboardingStatus): ConstitutionChoice[] =>
    status.application?.constitutionChoices ?? [];

export const resolveOnboardingScreen = (status: OnboardingStatus): OnboardingScreen => {
    if (!status.connected || !status.application) return 'landing';
    const code = status.application.status;
    if (PAN_STEP_STATUSES.includes(code)) return 'pan';
    if (code === 'CONSTITUTION_TYPE_PENDING' && constitutionChoicesOf(status).length > 0) {
        return 'constitution';
    }
    if (CKYC_OTP_STATUSES.includes(code)) return 'ckycOtp';
    if (code === 'CKYC_BULK_PENDING') return 'documents';
    if (code === 'WALLET_CREATED' && status.dashboardEntered) return 'dashboard';
    return 'review';
};

export const WALLET_ADMIN_ROLE = 'Admin';

export const canManageTeam = (status: OnboardingStatus): boolean => {
    const role = status.application?.role;
    return !role || role === WALLET_ADMIN_ROLE;
};

export const hasPendingWalletInvite = (status: OnboardingStatus): boolean =>
    Boolean(status.application?.pendingWalletInvite) &&
    resolveOnboardingScreen(status) !== 'dashboard';

export const shouldPollStatus = (status: OnboardingStatus): boolean =>
    resolveOnboardingScreen(status) === 'review' &&
    !UNPOLLED_REVIEW_STATUSES.includes(status.application?.status ?? '');

const CONSENT_UNCHECKED_STATUSES: CtrlPayApplicationStatus[] = [
    'EMAIL_ID_VERIFIED',
    'CONSENT_RECORDED',
    'DUPLICATE_PAN',
    'ACCOUNT_BLOCKED',
    'USER_BLOCKED',
];

export const needsConsentCheck = (status: OnboardingStatus): boolean =>
    status.connected &&
    Boolean(status.application) &&
    !CONSENT_UNCHECKED_STATUSES.includes(status.application?.status ?? '');

export const canRevisitPan = (code: CtrlPayApplicationStatus | undefined): boolean =>
    code === 'CKYC_BULK_PENDING' ||
    code === 'DUPLICATE_PAN' ||
    CKYC_OTP_STATUSES.includes(code ?? '');

export const stepIndexFor = (screen: OnboardingScreen): number => (screen === 'documents' ? 1 : 0);

export const isDocumentDone = (doc: OnboardingDocument): boolean =>
    doc.status === 'UPLOADED' || doc.status === 'VERIFIED';

export const checklistSlots = (checklist: OnboardingChecklist): OnboardingDocument[] => [
    checklist.panCard,
    ...checklist.entityDocuments,
    ...(checklist.ovd.required ? [checklist.ovd] : []),
    ...(checklist.ovdBack.required ? [checklist.ovdBack] : []),
];

export const documentProgress = (checklist: OnboardingChecklist) => {
    const entityTotal =
        checklist.requirement === 'any'
            ? Math.min(1, checklist.entityDocuments.length)
            : checklist.entityDocuments.length;
    const total =
        1 + entityTotal + (checklist.ovd.required ? 1 : 0) + (checklist.ovdBack.required ? 1 : 0);
    const done = checklistSlots(checklist).filter(isDocumentDone).length;
    return { done: Math.min(done, total), total };
};

export const DOCUMENT_TOO_LARGE_MESSAGE = 'This file is too large. Please upload a smaller file.';

export const documentTypeProblem = (file: { type: string }): string | null =>
    ACCEPTED_DOCUMENT_TYPES.includes(file.type)
        ? null
        : 'Only PDF, JPG, PNG or TIFF files can be uploaded.';

export const documentFileProblem = (
    file: { type: string; size: number },
    fileName?: string
): string | null => {
    const typeProblem = documentTypeProblem(file);
    if (typeProblem) return typeProblem;
    if (fileName && peopleKycConfigFor(fileName)) {
        return file.size > PEOPLE_KYC_MAX_BYTES ? DOCUMENT_TOO_LARGE_MESSAGE : null;
    }
    return file.size > MAX_DOCUMENT_BYTES ? 'Files must be 5 MB or smaller.' : null;
};

export const readFileAsBase64 = (file: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const dataUrl = String(reader.result ?? '');
            resolve(dataUrl.slice(dataUrl.indexOf(',') + 1));
        };
        reader.onerror = () => reject(reader.error ?? new Error('The file could not be read.'));
        reader.readAsDataURL(file);
    });

export const readFileAsBytes = (file: Blob): Promise<Uint8Array> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
        reader.onerror = () => reject(reader.error ?? new Error('The file could not be read.'));
        reader.readAsArrayBuffer(file);
    });

export const base64ToBlob = (data: string, contentType: string): Blob =>
    new Blob([Uint8Array.from(atob(data), char => char.charCodeAt(0))], { type: contentType });

export const maskVpa = (vpa: string): string => {
    const [name, handle] = vpa.split('@');
    return `${name.slice(0, 4)}${'•'.repeat(Math.max(4, name.length - 4))}@${handle ?? ''}`;
};
