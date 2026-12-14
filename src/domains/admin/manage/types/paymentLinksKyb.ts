export type PaymentLinksKybStatus =
    | 'PENDING'
    | 'SUBMITTED'
    | 'UNDER_REVIEW'
    | 'VERIFIED'
    | 'REJECTED';

export type PaymentLinksKybDecision = Exclude<PaymentLinksKybStatus, 'PENDING' | 'SUBMITTED'>;

export interface PaymentLinksKybCorporate {
    companyName: string | null;
    accountNumber: string | null;
    contactPersonName: string | null;
    email: string | null;
    mobileNo: string | null;
}

export interface PaymentLinksKybRow extends PaymentLinksKybCorporate {
    credentialId: number;
    status: PaymentLinksKybStatus;
    businessType: string | null;
    businessTypeLabel: string | null;
    kybReference: string | null;
    submittedAt: string | null;
    vendorEmailStatus: boolean | null;
    credentialsConfigured: boolean;
    updatedAt: string;
}

export type PaymentLinksKybSummary = Partial<Record<PaymentLinksKybStatus, number>>;

export interface PaymentLinksKybFilters {
    searchText: string;
    status: PaymentLinksKybStatus | '';
    page: number;
    itemsPerPage: number;
}

export interface PaymentLinksKybListResponse {
    recordsTotal: number;
    data: PaymentLinksKybRow[];
}

export interface PaymentLinksKybUploadedDocument {
    fileName: string | null;
    documentType: string;
    sizeBytes: number;
    uploadedAt: string;
}

export interface PaymentLinksKybDocument {
    documentName: string;
    label: string;
    required: boolean;
    uploaded: PaymentLinksKybUploadedDocument | null;
}

export interface PaymentLinksKybVendorEmail {
    status: boolean | null;
    sentAt: string | null;
}

export interface PaymentLinksKybCredentials {
    keyId: string | null;
    configured: boolean;
    updatedAt: string | null;
}

export interface PaymentLinksKybDetailItem {
    label: string;
    value: string | null;
}

export interface PaymentLinksKybDetailGroup {
    title: string | null;
    items: PaymentLinksKybDetailItem[];
}

export interface PaymentLinksKybDetailSection {
    key: string;
    title: string;
    groups: PaymentLinksKybDetailGroup[];
}

export interface PaymentLinksKybDetail extends PaymentLinksKybCorporate {
    credentialId: number;
    status: PaymentLinksKybStatus;
    businessType: string | null;
    businessTypeLabel: string | null;
    kybReference: string | null;
    submittedAt: string | null;
    rejectionReason: string | null;
    reviewedAt: string | null;
    allowedStatuses: PaymentLinksKybDecision[];
    canEditCredentials: boolean;
    vendorEmail: PaymentLinksKybVendorEmail;
    credentials: PaymentLinksKybCredentials;
    details: PaymentLinksKybDetailSection[];
    documents: PaymentLinksKybDocument[];
}

export interface PaymentLinksKybMutationResult {
    message: string;
    application: PaymentLinksKybDetail;
    vendorEmailError: string | null;
}

export interface PaymentLinksKybDecisionValues {
    status: PaymentLinksKybDecision | '';
    rejectionReason: string;
}

export interface PaymentLinksKybCredentialValues {
    keyId: string;
    keySecret: string;
}

export type PaymentLinksKybUpdatePayload =
    | { status: PaymentLinksKybDecision; rejectionReason?: string }
    | PaymentLinksKybCredentialValues;
