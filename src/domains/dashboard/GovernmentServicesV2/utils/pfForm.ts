import { PfApplicantDetailsValues } from '../types';

export const PF_STEP_TITLES = ['Registration Details', 'Documents', 'Review & Submit'];

const PF_ACTIVITY_LIST_ENTITY_TYPES = ['private limited company', 'limited liability partnership', 'one person company'];

export const usesPfActivityList = (entityType?: string | null): boolean =>
    PF_ACTIVITY_LIST_ENTITY_TYPES.includes((entityType ?? '').trim().toLowerCase());

export const EMPTY_PF_VALUES: PfApplicantDetailsValues = {
    maleEmployeeCount: '',
    femaleEmployeeCount: '',
    totalEmployeeCount: '',
    primaryEmail: '',
    secondaryEmail: '',
    primaryMobile: '',
    secondaryMobile: '',
    natureOfBusiness: '',
    businessActivities: '',
    documents: {},
};

// Entity-based mandatory document matrix for PF Registration's Documents step — same shape and
// fallback-open-for-unmapped-entity-types behaviour as ESI Registration's getEsiRequiredDocuments
// (utils/esiForm.ts). Keys are the business entity type (lowercased/trimmed), values are the
// vendor doc_name entries (from getVendorServiceDocumentsApi's service-documents list) required
// for that entity type.
const PF_REQUIRED_DOCUMENTS_BY_ENTITY_TYPE: Record<string, string[]> = {
    trust: ['Trust Deed'],
    huf: ['HUF Deed'],
    'hindu undivided family': ['HUF Deed'],
    partnership: ['Partnership Deed', 'Partnership PAN'],
    'partnership firm': ['Partnership Deed', 'Partnership PAN'],
    opc: ['Incorporation Certificate'],
    'one person company': ['Incorporation Certificate'],
    llp: ['Incorporation Certificate'],
    'limited liability partnership': ['Incorporation Certificate'],
    'private limited company': ['Incorporation Certificate'],
    'public limited company': ['Incorporation Certificate'],
    plc: ['Incorporation Certificate'],
    company: ['Incorporation Certificate'],
    proprietorship: ['GST Certificate'],
    'sole proprietorship': ['GST Certificate'],
    individual: ['GST Certificate'],
};

const normalizePfDocMatch = (value?: string | null): string => (value ?? '').trim().toLowerCase();

export const getPfRequiredDocuments = <T extends { doc_name: string }>(
    documents: T[],
    entityType?: string | null
): T[] => {
    const required = PF_REQUIRED_DOCUMENTS_BY_ENTITY_TYPE[normalizePfDocMatch(entityType)];
    if (!required) return documents;
    const requiredNames = new Set(required.map(normalizePfDocMatch));
    return documents.filter((doc) => requiredNames.has(normalizePfDocMatch(doc.doc_name)));
};
