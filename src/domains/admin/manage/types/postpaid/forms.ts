import {
    FormDefinition,
    FormFieldOption,
    FormFieldType,
} from '@components/molecular/postpaidForm/types';

export type OnboardingFormStatus = 'draft' | 'active' | 'retired';

export interface OnboardingFormRow {
    id: string;
    tenantId: string;
    name: string;
    version: number;
    status: OnboardingFormStatus;
    publishedBy: string | null;
    publishedByName?: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface OnboardingFormDetail extends OnboardingFormRow, FormDefinition {}

export interface OnboardingFormDetailResponse {
    form: OnboardingFormDetail;
    pendingApprovalId: string | null;
}

export interface OnboardingFormsListPayload {
    status?: OnboardingFormStatus | '';
    page: number;
    itemsPerPage: number;
}

export interface OnboardingFormsListResponse {
    count: number;
    rows: OnboardingFormRow[];
}

export interface OnboardingFormTemplate extends FormDefinition {
    name: string;
}

export type CreateOnboardingFormPayload = OnboardingFormTemplate;

export interface FormFieldUsageEngine {
    id: string;
    name: string;
    version: number;
    status: string;
    isDefault: boolean;
}

export interface FormFieldUsage {
    fieldKey: string;
    engines: FormFieldUsageEngine[];
}

export interface PublishOnboardingFormResponse {
    approvalId: string;
    status: 'pending';
}

export interface FieldEditorValues {
    key: string;
    label: string;
    type: FormFieldType;
    section: string;
    required: boolean;
    span: '1' | '2';
    placeholder: string;
    help: string;
    pattern: string;
    patternMessage: string;
    prefillFrom: string;
    reviewLabel: string;
    reviewValue: string;
    reviewGroup: string;
    linkText: string;
    linkHrefFrom: string;
    showIfField: string;
    showIfEquals: string;
    options: FormFieldOption[];
}
