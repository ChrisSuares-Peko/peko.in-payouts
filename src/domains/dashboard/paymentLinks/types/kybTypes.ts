export type KybApplicationStatus =
    | 'PENDING'
    | 'SUBMITTED'
    | 'UNDER_REVIEW'
    | 'VERIFIED'
    | 'REJECTED';

export type KybStepKey = 'basicInformation' | 'businessDetails' | 'address' | 'bankDetails';

export type KybFieldType = 'text' | 'textarea' | 'select' | 'date';

export interface KybFieldOption {
    value: string;
    label: string;
}

export interface KybFieldMessages {
    required: string;
    pattern: string | null;
    max: string | null;
    whitespace: string;
    consecutiveWhitespace: string;
    invalid: string;
    future: string;
}

export interface KybFormField {
    name: string;
    label: string;
    type: KybFieldType;
    required: boolean;
    hint: string | null;
    maxLength: number | null;
    uppercase: boolean;
    input: 'digits' | 'decimal' | null;
    options: KybFieldOption[];
    notAfterToday: boolean;
    fullWidth: boolean;
    pattern: { source: string; flags: string } | null;
    messages: KybFieldMessages;
}

export interface KybFieldGroup {
    title: string | null;
    fields: KybFormField[];
}

export interface KybFormStep {
    key: KybStepKey;
    title: string;
    groups: KybFieldGroup[];
}

export interface KybChecklistDocument {
    documentName: string;
    label: string;
    hint: string | null;
    required: boolean;
    maxBytes: number;
}

export interface KybBusinessTypeOption {
    value: string;
    label: string;
    documents: KybChecklistDocument[];
    documentFields: KybFormField[];
}

export interface KybForm {
    steps: KybFormStep[];
    businessTypes: KybBusinessTypeOption[];
    acceptedFormats: string[];
    maxTotalBytes: number;
}

export type KybFieldValues = Record<string, string>;

export interface KybApplicationDetails {
    basicInformation: KybFieldValues | null;
    businessDetails: KybFieldValues | null;
    address: KybFieldValues | null;
    bankDetails: KybFieldValues | null;
    documentDetails: KybFieldValues | null;
}

export interface KybUploadedDocument {
    fileName: string | null;
    documentType: string;
    sizeBytes: number;
    uploadedAt: string;
}

export interface KybStatus {
    status: KybApplicationStatus;
    businessType: string | null;
    kybReference: string | null;
    rejectionReason: string | null;
    submittedAt: string | null;
    reviewedAt: string | null;
    editable: boolean;
    details: KybApplicationDetails;
    documents: Record<string, KybUploadedDocument>;
    totalUsedBytes: number;
    maxTotalBytes: number;
}

export interface KybRequestBase {
    userId: string | number;
    userType: string;
}
