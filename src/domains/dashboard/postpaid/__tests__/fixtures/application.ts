import { PostpaidApplication } from '../../types';

export const installMatchMedia = () => {
    if (typeof window.matchMedia === 'function') return;
    Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: (query: string) => ({
            matches: false,
            media: query,
            onchange: null,
            addListener: () => undefined,
            removeListener: () => undefined,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            dispatchEvent: () => false,
        }),
    });
};

export const form: PostpaidApplication['form'] = {
    id: '6',
    name: 'Form',
    version: 1,
    fields: [
        {
            key: 'companyName',
            section: 'company',
            type: 'text',
            label: 'Registered company name',
            placeholder: 'Registered name',
            required: true,
            prefillFrom: 'corporate.name',
        },
        {
            key: 'gstin',
            section: 'company',
            type: 'text',
            label: 'GSTIN',
            placeholder: 'GSTIN',
            prefillFrom: 'corporate.gstin',
        },
        {
            key: 'pinCode',
            section: 'company',
            type: 'text',
            label: 'PIN code',
            placeholder: 'PIN code',
            required: true,
            pattern: '^\\d{6}$',
            patternMessage: 'Enter a 6-digit PIN code',
            prefillFrom: 'corporate.address.pinCode',
        },
        {
            key: 'signatoryName',
            section: 'signatory',
            type: 'text',
            label: 'Full name',
            placeholder: 'Full name',
            required: true,
        },
        {
            key: 'consentTerms',
            section: 'consents',
            type: 'consent',
            label: 'I have read the',
            required: true,
            link: { text: 'Peko Postpaid terms', hrefFrom: 'config.postpaidTermsUrl' },
        },
    ],
    requiredDocuments: [
        { documentType: 'pan', step: 'documents', label: 'Company PAN card', required: true },
        {
            documentType: 'boardResolution',
            step: 'signatory',
            label: 'Board resolution',
            required: true,
        },
    ],
    layout: {
        sections: [
            { key: 'company', step: 'business', title: 'Company' },
            { key: 'signatory', step: 'signatory', title: 'Authorised signatory' },
            { key: 'consents', step: 'signatory', title: 'Consents' },
        ],
        reviewGroups: [],
        uploadRules: { accept: ['.pdf', '.jpg', '.png'], maxSizeMb: 20 },
    },
};

export const application = (over: Partial<PostpaidApplication> = {}): PostpaidApplication => ({
    id: '5',
    reference: 'PPA-5',
    status: 'draft',
    stage: null,
    formId: '6',
    formVersion: 1,
    answers: {},
    documents: [],
    remarks: null,
    draftSavedAt: '2026-07-14T05:34:00.000Z',
    submittedAt: null,
    timeline: [],
    requests: [],
    offer: null,
    account: null,
    reapplyFrom: null,
    form,
    ...over,
});

export const filledDraft = () =>
    application({
        answers: {
            companyName: 'Acme',
            gstin: '29ABCDE1234F1Z5',
            pinCode: '560001',
            signatoryName: 'Ananya Rao',
            consentTerms: true,
        },
        documents: [
            {
                id: '1',
                documentType: 'pan',
                originalName: 'company-pan.pdf',
                status: 'uploaded',
                uploadedAt: '2026-07-14T05:40:00.000Z',
            },
            {
                id: '2',
                documentType: 'boardResolution',
                originalName: 'board-resolution.pdf',
                status: 'uploaded',
                uploadedAt: '2026-07-14T05:41:00.000Z',
            },
        ],
    });

export const submittedApplication = (over: Partial<PostpaidApplication> = {}) =>
    application({
        ...filledDraft(),
        status: 'submitted',
        stage: 'submitted',
        draftSavedAt: null,
        submittedAt: '2026-07-14T05:50:00.000Z',
        timeline: [{ label: 'Application submitted', at: '2026-07-14T05:50:00.000Z' }],
        ...over,
    });
