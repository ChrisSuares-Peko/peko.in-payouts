export type FormFieldType =
    | 'text'
    | 'textarea'
    | 'select'
    | 'date'
    | 'amount'
    | 'number'
    | 'radio'
    | 'checkboxGroup'
    | 'email'
    | 'phone'
    | 'consent';

export type FormStep = 'business' | 'documents' | 'signatory' | 'review';

export type SectionStep = 'business' | 'signatory';

export type DocumentStep = 'documents' | 'signatory';

export type DocumentPeriod = 'last6Months' | 'last12Months';

export interface FormFieldOption {
    value: string;
    label: string;
}

export interface FormFieldLink {
    text: string;
    href?: string;
    hrefFrom?: string;
}

export interface FormFieldDefinition {
    key: string;
    section: string;
    type: FormFieldType;
    label: string;
    required?: boolean;
    options?: FormFieldOption[];
    showIf?: { field: string; equals: string | number | boolean };
    help?: string;
    placeholder?: string;
    pattern?: string;
    patternMessage?: string;
    prefillFrom?: string;
    span?: 1 | 2;
    link?: FormFieldLink;
    reviewLabel?: string;
    reviewValue?: string;
    reviewGroup?: string;
}

export interface FormDocumentDefinition {
    documentType: string;
    step: DocumentStep;
    label: string;
    description?: string;
    required?: boolean;
    multiple?: boolean;
    period?: DocumentPeriod;
    hint?: string;
    reviewLabel?: string;
    section?: string;
}

export interface FormSection {
    key: string;
    step: SectionStep;
    title: string;
    description?: string;
}

export interface ReviewGroup {
    key: string;
    label: string;
    template: string;
}

export interface UploadRules {
    accept: string[];
    maxSizeMb: number;
}

export interface FormLayout {
    sections: FormSection[];
    reviewGroups: ReviewGroup[];
    uploadRules: UploadRules;
}

export interface FormDefinition {
    fields: FormFieldDefinition[];
    requiredDocuments: FormDocumentDefinition[];
    layout: FormLayout;
}

export type FormValues = Record<string, string | string[] | boolean>;

export interface UploadedFile {
    id: string;
    originalName: string;
    status: 'uploaded' | 'verified' | 'rejected';
    rejectReason?: string | null;
}

export interface UploadedFilePayload {
    base64: string;
    format: string;
    name: string;
}

export type UploadedByType = Record<string, UploadedFile[]>;

export interface DocumentHandlers {
    uploaded: UploadedByType;
    busy?: Record<string, boolean>;
    disabled?: boolean;
    onUpload: (
        document: FormDocumentDefinition,
        file: UploadedFilePayload
    ) => void | Promise<unknown>;
    onRemove?: (document: FormDocumentDefinition, file: UploadedFile) => void;
}

export const FORM_STEPS: { key: FormStep; title: string; description: string }[] = [
    { key: 'business', title: 'Business details', description: 'Company information' },
    { key: 'documents', title: 'Documents', description: 'KYB documents' },
    { key: 'signatory', title: 'Authorised signatory', description: 'Signatory and consents' },
    { key: 'review', title: 'Review and submit', description: 'Check everything' },
];
