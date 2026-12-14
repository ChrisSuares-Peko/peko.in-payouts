import { EsiApplicantDetailsValues } from '../types';

export const ESI_STEP_TITLES = ['Registration Details', 'Documents', 'Preview'];

const ESI_ACTIVITY_LIST_ENTITY_TYPES = ['private limited company', 'limited liability partnership', 'one person company'];

export const usesEsiActivityList = (entityType?: string | null): boolean =>
    ESI_ACTIVITY_LIST_ENTITY_TYPES.includes((entityType ?? '').trim().toLowerCase());

export const EMPTY_ESI_VALUES: EsiApplicantDetailsValues = {
    totalEmployeeCount: '',
    maleEmployeeCount: '',
    femaleEmployeeCount: '',
    primaryEmail: '',
    secondaryEmail: '',
    primaryMobile: '',
    secondaryMobile: '',
    natureOfBusiness: '',
    businessActivities: '',
    documents: {},
};

// Entity-based mandatory document matrix for ESI Registration's Documents step. Keys are the
// business entity type (lowercased/trimmed), values are the vendor doc_name entries (from
// getVendorServiceDocumentsApi's service-documents list) required for that entity type. An
// unmapped/unknown entity type "falls open" — every vendor-listed document is shown, same
// fallback used for TAN Registration's own entity-based document matrix.
const ESI_REQUIRED_DOCUMENTS_BY_ENTITY_TYPE: Record<string, string[]> = {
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

const normalizeEsiDocMatch = (value?: string | null): string => (value ?? '').trim().toLowerCase();

export const getEsiRequiredDocuments = <T extends { doc_name: string }>(
    documents: T[],
    entityType?: string | null
): T[] => {
    const required = ESI_REQUIRED_DOCUMENTS_BY_ENTITY_TYPE[normalizeEsiDocMatch(entityType)];
    if (!required) return documents;
    const requiredNames = new Set(required.map(normalizeEsiDocMatch));
    return documents.filter((doc) => requiredNames.has(normalizeEsiDocMatch(doc.doc_name)));
};
