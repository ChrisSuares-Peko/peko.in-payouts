import { PanApplicantDetailsValues } from '../types';

export const PAN_REGISTRATION_SERVICE_ID = 59;

export const isPanRegistrationService = (serviceId?: number | null) =>
    serviceId === PAN_REGISTRATION_SERVICE_ID;

export const PAN_STEP_TITLES = ['Application Details', 'Documents', 'Review & Submit'];

export const PAN_SALUTATION_OPTIONS = [
    { label: 'Mr.', value: 'Mr.' },
    { label: 'Mrs.', value: 'Mrs.' },
    { label: 'Ms.', value: 'Ms.' },
    { label: 'M/s.', value: 'M/s.' },
];

export const DSC_AVAILABLE_OPTIONS = [
    { label: 'Yes', value: 'Yes' },
    { label: 'No', value: 'No' },
];

export const EMPTY_PAN_VALUES: PanApplicantDetailsValues = {
    salutation: '',
    authorizedPersonId: '',
    authorizedPerson: '',
    dscAvailable: '',
    documents: {},
};

const PAN_COMMON_DOCUMENT_NAMES = ['Company PAN', 'Address Proof'];

const PAN_REQUIRED_DOCUMENTS_BY_ENTITY_TYPE: Record<string, string[]> = {
    partnership: ['Partnership Deed'],
    'partnership firm': ['Partnership Deed'],
    'one person company': ['Incorporation Certificate'],
    opc: ['Incorporation Certificate'],
    'limited liability partnership': ['Incorporation Certificate'],
    llp: ['Incorporation Certificate'],
    'private limited company': ['Incorporation Certificate'],
    'public limited company': ['Incorporation Certificate'],
    company: ['Incorporation Certificate'],
    plc: ['Incorporation Certificate'],
    huf: ['HUF Deed'],
    'hindu undivided family': ['HUF Deed'],
    association: ['Association Deed'],
    'association of persons': ['Association Deed'],
    society: ['Society Deed'],
    trust: ['Trust Deed'],
    individual: ['Aadhaar'],
};

const normalizePanDocMatch = (value?: string | null): string => (value ?? '').trim().toLowerCase();

export const getPanRequiredDocuments = <T extends { doc_name: string }>(
    documents: T[],
    entityType?: string | null
): T[] => {
    const entitySpecific = PAN_REQUIRED_DOCUMENTS_BY_ENTITY_TYPE[normalizePanDocMatch(entityType)] ?? [];
    const requiredNames = new Set([...PAN_COMMON_DOCUMENT_NAMES, ...entitySpecific].map(normalizePanDocMatch));
    return documents.filter((doc) => requiredNames.has(normalizePanDocMatch(doc.doc_name)));
};

export const composePanBusinessAddress = (business: {
    address_line1?: string;
    address_line2?: string;
    city?: string;
    state?: string;
    pincode?: string | number | null;
    country?: string;
} | null): string =>
    [
        business?.address_line1,
        business?.address_line2,
        business?.city,
        business?.state,
        business?.pincode,
        business?.country,
    ]
        .filter(Boolean)
        .join(', ');
