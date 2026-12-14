import { tanApplicationSchema } from '../schema';
import { TanFormValues } from '../types';

export const STEP_TITLES = ['Application Details', 'Documents', 'Review & Submit'];

const TAN_NO_BUSINESS_DOCUMENTS_ENTITY_TYPES = ['individual', 'proprietorship', 'sole proprietor', 'sole proprietorship'];

const TAN_REQUIRED_BUSINESS_DOCUMENTS_BY_ENTITY_TYPE: Record<string, string[]> = {
    partnership: ['Partnership Deed'],
    'partnership firm': ['Partnership Deed'],
    'one person company': ['Company PAN', 'Incorporation Certificate'],
    'limited liability partnership': ['Company PAN', 'Incorporation Certificate'],
    'private limited company': ['Company PAN', 'Incorporation Certificate'],
    'public limited company': ['Company PAN', 'Incorporation Certificate'],
    'section 8 company': ['Company PAN', 'Incorporation Certificate'],
    'nidhi company': ['Company PAN', 'Incorporation Certificate'],
    'indian subsidiary': ['Company PAN', 'Incorporation Certificate'],
    'producer company': ['Company PAN', 'Incorporation Certificate'],
    huf: ['HUF Deed'],
    trust: ['Trust Deed'],
    association: ['Association Deed'],
    aop: ['Association Deed'],
    'association of persons': ['Association Deed'],
    society: ['Society Deed'],
};

const normalizeTanDocMatch = (value?: string | null): string => (value ?? '').trim().toLowerCase();

export const getTanRequiredBusinessDocuments = <T extends { doc_name: string }>(
    documents: T[],
    entityType?: string | null
): T[] => {
    const key = normalizeTanDocMatch(entityType);
    if (TAN_NO_BUSINESS_DOCUMENTS_ENTITY_TYPES.includes(key)) return [];
    const required = TAN_REQUIRED_BUSINESS_DOCUMENTS_BY_ENTITY_TYPE[key];
    if (!required) return documents;
    const requiredNames = new Set(required.map(normalizeTanDocMatch));
    return documents.filter((doc) => requiredNames.has(normalizeTanDocMatch(doc.doc_name)));
};

export const STEP_VALIDATION_SCHEMAS = [tanApplicationSchema, undefined, undefined];

export const EMPTY_TAN_VALUES: TanFormValues = {
    salutation: '',
    authorizedPerson: '',
    dscAvailable: 'Yes',
};
