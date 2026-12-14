import {
    PaymentLinksKybDetail,
    PaymentLinksKybDetailSection,
    PaymentLinksKybDocument,
    PaymentLinksKybRow,
} from '../../types/paymentLinksKyb';

export const APPLICATION_DETAILS: PaymentLinksKybDetailSection[] = [
    {
        key: 'basicInformation',
        title: 'Basic Information',
        groups: [
            {
                title: null,
                items: [
                    { label: 'Merchant Name', value: 'Acme Traders' },
                    { label: 'Contact Number', value: '9876543210' },
                    { label: 'Website URL', value: null },
                    { label: 'Entity Type', value: 'Private Limited' },
                ],
            },
        ],
    },
    {
        key: 'businessDetails',
        title: 'Business Details',
        groups: [
            {
                title: 'Business Profile',
                items: [
                    { label: 'Business PAN', value: 'ABCDE1234F' },
                    { label: 'Business Establishment Date', value: 'April 15, 2020' },
                ],
            },
            {
                title: 'Fee Structure',
                items: [{ label: 'Fee Model', value: 'Prepaid' }],
            },
        ],
    },
    {
        key: 'bankDetails',
        title: 'Bank Details',
        groups: [
            {
                title: null,
                items: [
                    { label: 'Bank Account Number', value: null },
                    { label: 'IFSC Code', value: null },
                ],
            },
        ],
    },
];

export const PAN_DOCUMENT: PaymentLinksKybDocument = {
    documentName: 'PaymentLink_Pan',
    label: 'Business PAN',
    required: true,
    uploaded: {
        fileName: 'pan.pdf',
        documentType: 'pdf',
        sizeBytes: 1536,
        uploadedAt: '2026-12-01T10:00:00.000Z',
    },
};

export const GST_DOCUMENT: PaymentLinksKybDocument = {
    documentName: 'PaymentLink_Gst',
    label: 'GST certificate',
    required: true,
    uploaded: {
        fileName: null,
        documentType: 'png',
        sizeBytes: 2 * 1024 * 1024,
        uploadedAt: '2026-12-02T10:00:00.000Z',
    },
};

export const MISSING_DOCUMENT: PaymentLinksKybDocument = {
    documentName: 'PaymentLink_Coi',
    label: 'Certificate of incorporation',
    required: true,
    uploaded: null,
};

export const OPTIONAL_DOCUMENT: PaymentLinksKybDocument = {
    documentName: 'PaymentLink_Other',
    label: 'Other document',
    required: false,
    uploaded: null,
};

export const kybApplication = (
    overrides: Partial<PaymentLinksKybDetail> = {}
): PaymentLinksKybDetail => ({
    credentialId: 42,
    companyName: 'Acme Traders',
    accountNumber: '100000726',
    contactPersonName: 'Jane Doe',
    email: 'jane@acme.test',
    mobileNo: '9876543210',
    status: 'UNDER_REVIEW',
    businessType: 'PRIVATE_LIMITED',
    businessTypeLabel: 'Private Limited Company',
    kybReference: 'PLKYB-0042',
    submittedAt: '2026-12-01T10:00:00.000Z',
    rejectionReason: null,
    reviewedAt: null,
    allowedStatuses: ['VERIFIED', 'REJECTED'],
    canEditCredentials: true,
    vendorEmail: { status: true, sentAt: '2026-12-02T10:00:00.000Z' },
    credentials: { keyId: null, configured: false, updatedAt: null },
    details: APPLICATION_DETAILS,
    documents: [PAN_DOCUMENT],
    ...overrides,
});

export const kybRow = (overrides: Partial<PaymentLinksKybRow> = {}): PaymentLinksKybRow => ({
    credentialId: 42,
    companyName: 'Acme Traders',
    accountNumber: '100000726',
    contactPersonName: 'Jane Doe',
    email: 'jane@acme.test',
    mobileNo: '9876543210',
    status: 'SUBMITTED',
    businessType: 'PRIVATE_LIMITED',
    businessTypeLabel: 'Private Limited Company',
    kybReference: 'PLKYB-0042',
    submittedAt: '2026-12-01T10:00:00.000Z',
    vendorEmailStatus: null,
    credentialsConfigured: false,
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
});
