// eslint-disable-next-line import/no-extraneous-dependencies
import { vi } from 'vitest';

import type { KybOnboardingController } from '../../hooks/useKybOnboarding';
import type {
    KybApplicationDetails,
    KybBusinessTypeOption,
    KybChecklistDocument,
    KybFieldType,
    KybForm,
    KybFormField,
    KybFormStep,
    KybStatus,
    KybUploadedDocument,
} from '../../types/kybTypes';

export const MB = 1024 * 1024;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const requiredMessageOf = (type: KybFieldType, subject: string) => {
    if (type === 'select')
        return `Please select ${/^[aeiou]/i.test(subject) ? 'an' : 'a'} ${subject}`;
    if (type === 'date') return `Please select the ${subject}`;
    return `Please enter the ${subject}`;
};

export const fieldOf = (
    name: string,
    label: string,
    overrides: Partial<Omit<KybFormField, 'name' | 'label' | 'messages'>> = {},
    subject = label.toLowerCase()
): KybFormField => {
    const type = overrides.type ?? 'text';
    const maxLength = overrides.maxLength ?? null;
    return {
        name,
        label,
        type,
        required: true,
        hint: null,
        maxLength,
        uppercase: false,
        input: null,
        options: [],
        notAfterToday: false,
        fullWidth: type === 'textarea',
        pattern: null,
        ...overrides,
        messages: {
            required: requiredMessageOf(type, subject),
            pattern: overrides.pattern ? `Please enter a valid ${subject}` : null,
            max: maxLength ? `${capitalize(subject)} cannot exceed ${maxLength} characters` : null,
            whitespace: `${capitalize(subject)} cannot start with whitespace`,
            consecutiveWhitespace: `${capitalize(subject)} cannot contain consecutive whitespaces`,
            invalid:
                type === 'select' || type === 'date'
                    ? `Please select a valid ${subject}`
                    : `Please enter a valid ${subject}`,
            future: `${capitalize(subject)} cannot be in the future`,
        },
    };
};

const ENTITY_TYPE_OPTIONS = [
    { value: 'INDIVIDUAL', label: 'Individual' },
    { value: 'PRIVATE_LIMITED', label: 'Private Limited' },
];

export const BASIC_INFORMATION_STEP: KybFormStep = {
    key: 'basicInformation',
    title: 'Basic Information',
    groups: [
        {
            title: null,
            fields: [
                fieldOf('merchantName', 'Merchant Name', { maxLength: 100 }),
                fieldOf('contactNumber', 'Contact Number', {
                    input: 'digits',
                    maxLength: 10,
                    pattern: { source: '^[6-9]\\d{9}$', flags: '' },
                }),
                fieldOf('businessType', 'Entity Type', {
                    type: 'select',
                    options: ENTITY_TYPE_OPTIONS,
                }),
            ],
        },
    ],
};

export const BUSINESS_DETAILS_STEP: KybFormStep = {
    key: 'businessDetails',
    title: 'Business Details',
    groups: [
        {
            title: 'Business Profile',
            fields: [
                fieldOf(
                    'businessPan',
                    'Business PAN',
                    {
                        uppercase: true,
                        maxLength: 10,
                        pattern: { source: '^[A-Z]{5}[0-9]{4}[A-Z]$', flags: '' },
                    },
                    'business PAN'
                ),
                fieldOf('incorporationDate', 'Date of Incorporation', {
                    type: 'date',
                    notAfterToday: true,
                }),
            ],
        },
        {
            title: 'Transactions',
            fields: [
                fieldOf('businessDescription', 'Business Description', {
                    type: 'textarea',
                    required: false,
                    maxLength: 500,
                }),
            ],
        },
    ],
};

export const ADDRESS_STEP: KybFormStep = {
    key: 'address',
    title: 'Address Fields',
    groups: [
        {
            title: null,
            fields: [
                fieldOf('city', 'City', { maxLength: 50 }),
                fieldOf('pincode', 'Pincode', {
                    input: 'digits',
                    maxLength: 6,
                    pattern: { source: '^[1-9]\\d{5}$', flags: '' },
                }),
            ],
        },
    ],
};

export const BANK_DETAILS_STEP: KybFormStep = {
    key: 'bankDetails',
    title: 'Bank Details',
    groups: [
        {
            title: null,
            fields: [
                fieldOf('accountNumber', 'Account Number', {
                    input: 'digits',
                    maxLength: 18,
                    pattern: { source: '^\\d{9,18}$', flags: '' },
                }),
                fieldOf(
                    'ifsc',
                    'IFSC',
                    {
                        uppercase: true,
                        maxLength: 11,
                        pattern: { source: '^[A-Z]{4}0[A-Z0-9]{6}$', flags: '' },
                    },
                    'IFSC'
                ),
            ],
        },
    ],
};

export const documentOf = (
    documentName: string,
    label: string,
    overrides: Partial<KybChecklistDocument> = {}
): KybChecklistDocument => ({
    documentName,
    label,
    hint: null,
    required: true,
    maxBytes: 5 * MB,
    ...overrides,
});

export const SIGNATORY_AUTHORITY = documentOf(
    'PaymentLink_Signatory_Authority',
    'Signatory Authority',
    { hint: 'Signed authority letter' }
);
export const PAN_CARD = documentOf('PaymentLink_Pan_Card', 'PAN Card');
export const CERTIFICATE_OF_INCORPORATION = documentOf(
    'PaymentLink_Certificate_Of_Incorporation',
    'Certificate of Incorporation',
    { maxBytes: 20 * MB }
);
export const COMPANY_PAN = documentOf('PaymentLink_Business_Pan', 'Company PAN');

export const CIN_FIELD = fieldOf(
    'cin',
    'CIN',
    {
        uppercase: true,
        maxLength: 21,
        hint: 'e.g. U12345MH2024PTC123456',
        pattern: { source: '^[LU]\\d{5}[A-Z]{2}\\d{4}[A-Z]{3}\\d{6}$', flags: '' },
    },
    'CIN'
);

export const INDIVIDUAL: KybBusinessTypeOption = {
    value: 'INDIVIDUAL',
    label: 'Individual',
    documents: [SIGNATORY_AUTHORITY, PAN_CARD],
    documentFields: [],
};

export const PRIVATE_LIMITED: KybBusinessTypeOption = {
    value: 'PRIVATE_LIMITED',
    label: 'Private Limited',
    documents: [SIGNATORY_AUTHORITY, CERTIFICATE_OF_INCORPORATION, COMPANY_PAN],
    documentFields: [CIN_FIELD],
};

export const KYB_FORM: KybForm = {
    steps: [BASIC_INFORMATION_STEP, BUSINESS_DETAILS_STEP, ADDRESS_STEP, BANK_DETAILS_STEP],
    businessTypes: [INDIVIDUAL, PRIVATE_LIMITED],
    acceptedFormats: ['pdf', 'jpg', 'jpeg', 'png'],
    maxTotalBytes: 20 * MB,
};

export const EMPTY_DETAILS: KybApplicationDetails = {
    basicInformation: null,
    businessDetails: null,
    address: null,
    bankDetails: null,
    documentDetails: null,
};

export const COMPLETE_DETAILS: KybApplicationDetails = {
    basicInformation: {
        merchantName: 'Acme Traders',
        contactNumber: '9876543210',
        businessType: 'PRIVATE_LIMITED',
    },
    businessDetails: { businessPan: 'ABCDE1234F', incorporationDate: '2020-04-15' },
    address: { city: 'Bengaluru', pincode: '560038' },
    bankDetails: { accountNumber: '123456789012', ifsc: 'HDFC0001234' },
    documentDetails: null,
};

export const uploadedOf = (fileName: string | null, sizeBytes = 1536): KybUploadedDocument => ({
    fileName,
    documentType: 'application/pdf',
    sizeBytes,
    uploadedAt: '2026-12-01T10:00:00.000Z',
});

export const statusOf = (overrides: Partial<KybStatus> = {}): KybStatus => ({
    status: 'PENDING',
    businessType: null,
    kybReference: null,
    rejectionReason: null,
    submittedAt: null,
    reviewedAt: null,
    editable: true,
    details: EMPTY_DETAILS,
    documents: {},
    totalUsedBytes: 0,
    maxTotalBytes: 20 * MB,
    ...overrides,
});

export const kybOf = (
    overrides: Partial<KybOnboardingController> = {}
): KybOnboardingController => ({
    status: null,
    statusLoading: false,
    statusFailed: false,
    form: null,
    formLoading: false,
    formFailed: false,
    busyKey: null,
    fetchStatus: vi.fn(),
    fetchForm: vi.fn(),
    saveStep: vi.fn().mockResolvedValue(false),
    uploadDocument: vi.fn().mockResolvedValue(false),
    removeDocument: vi.fn().mockResolvedValue(false),
    submit: vi.fn().mockResolvedValue(false),
    ...overrides,
});
