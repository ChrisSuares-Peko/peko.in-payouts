import { IecApplicantDetailsValues } from '../types';

export const IEC_STEP_TITLES = ['Application Details', 'Documents', 'Preview'];

export const SALUTATION_OPTIONS = [
    { label: 'Mr.', value: 'Mr.' },
    { label: 'Mrs.', value: 'Mrs.' },
    { label: 'Dr.', value: 'Dr.' },
    { label: 'Ms.', value: 'Ms.' },
    { label: 'Miss.', value: 'Miss.' },
    { label: 'Prof.', value: 'Prof.' },
];

export type PreferredSector = 'Import' | 'Export' | 'Others';

export const PREFERRED_SECTOR_OPTIONS: { label: string; value: PreferredSector }[] = [
    { label: 'Import', value: 'Import' },
    { label: 'Export', value: 'Export' },
    { label: 'Others', value: 'Others' },
];


const IEC_REQUIRED_DOCUMENTS_BY_ENTITY_TYPE: Record<string, string[]> = {
    proprietorship: ['GST Certificate', 'Current Account Bank Proof'],
    individual: ['GST Certificate', 'Current Account Bank Proof'],
    'body of individuals': ['GST Certificate', 'Current Account Bank Proof'],
    partnership: ['Partnership Deed', 'GST Certificate', 'Current Bank Proof'],
    'partnership firm': ['Partnership Deed', 'GST Certificate', 'Current Bank Proof'],
    trust: ['Trust Deed', 'Business Place Proof', 'Bank Proof'],
    society: ['Trust Deed', 'Business Place Proof', 'Bank Proof'],
    club: ['Trust Deed', 'Business Place Proof', 'Bank Proof'],
    'association of persons': ['Trust Deed', 'Business Place Proof', 'Bank Proof'],
    huf: ['HUF Deed', 'Business Place Proof', 'Bank Proof'],
    'private limited company': ['GST Certificate', 'Current Bank Proof', 'Incorporation Certificate'],
    'one person company': ['GST Certificate', 'Current Bank Proof', 'Incorporation Certificate'],
    'limited liability partnership': ['Certificate of Incorporation', 'GST Certificate', 'Current Account Bank Proof'],
    'section 8 company': ['Certificate of Incorporation', 'GST Certificate', 'Current Account Bank Proof'],
    'indian subsidiary': ['Certificate of Incorporation', 'GST Certificate', 'Current Account Bank Proof'],
    'public limited company': ['Certificate of Incorporation', 'GST Certificate', 'Current Account Bank Proof'],
    'nidhi company': ['Certificate of Incorporation', 'GST Certificate', 'Current Account Bank Proof'],
    'producer company': ['Certificate of Incorporation', 'GST Certificate', 'Current Account Bank Proof'],
};

const normalize = (value?: string | null): string => (value ?? '').trim().toLowerCase();

const DOC_NAME_SYNONYMS: Record<string, string[]> = {
    // Any ONE of these satisfies Business Place Proof — not all three.
    'business place proof': ['Utility Bill', 'Rental Agreement', 'Legal Ownership Document'],
    // Any ONE of these satisfies Bank Proof — not all of them.
    'bank proof': ['Bank Statement', 'Cancelled Bank Cheque', 'Current Account Bank Proof', 'Current Bank Proof'],
    'current account bank proof': ['Bank Statement', 'Cancelled Bank Cheque', 'Current Account Bank Proof', 'Current Bank Proof'],
    'current bank proof': ['Bank Statement', 'Cancelled Bank Cheque', 'Current Account Bank Proof', 'Current Bank Proof'],
    'incorporation certificate': ['Incorporation Certificate', 'Certificate of Incorporation'],
    'certificate of incorporation': ['Incorporation Certificate', 'Certificate of Incorporation'],
};

const dedupeByDocName = <T extends { doc_name: string }>(documents: T[]): T[] => {
    const seen = new Set<string>();
    return documents.filter((doc) => {
        const key = normalize(doc.doc_name);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
};

// One group per conceptual required document (e.g. "Business Place Proof"). A group is satisfied
// by uploading any ONE of its `options` — the vendor can return several alternative document names
// (Utility Bill / Rental Agreement / Legal Ownership Document) for the same requirement, and only
// one of them is actually needed, not all of them.
export interface IecDocumentGroup<T> {
    key: string;
    label: string;
    options: T[];
}

export const groupIecDocumentsForEntityType = <T extends { doc_name: string }>(
    documents: T[],
    entityType?: string | null
): IecDocumentGroup<T>[] => {
    const required = IEC_REQUIRED_DOCUMENTS_BY_ENTITY_TYPE[normalize(entityType)];
    if (!required) {
        // Unknown entity type — no grouping info available, each vendor document stands on its own.
        return dedupeByDocName(documents).map((doc) => ({
            key: normalize(doc.doc_name),
            label: doc.doc_name,
            options: [doc],
        }));
    }
    return required
        .map((label) => {
            const names = new Set((DOC_NAME_SYNONYMS[normalize(label)] ?? [label]).map(normalize));
            return {
                key: normalize(label),
                label,
                options: dedupeByDocName(documents.filter((doc) => names.has(normalize(doc.doc_name)))),
            };
        })
        .filter((group) => group.options.length > 0);
};

export const EMPTY_IEC_VALUES: IecApplicantDetailsValues = {
    businessApplicationId: '',
    salutation: '',
    entityType: '',
    authorizedPersonId: '',
    authorizedPerson: '',
    preferredSectors: [],
    importDetails: [],
    exportDetails: [],
    othersDetails: [],
};
