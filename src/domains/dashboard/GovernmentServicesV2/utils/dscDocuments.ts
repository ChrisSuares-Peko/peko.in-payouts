import { IdentityPath } from './dscForm';

// A required paper slot that any one of several vendor document types can satisfy (the doc's
// "Aadhaar or Aadhaar Zip", "Bank Statement or GST Registration Certificate", ...).
export interface DocumentGroup {
    key: string;
    label: string;
    matchers: RegExp[];
}

const PASSPORT_PHOTO = /passport\s*photo|^photo(graph)?$/i;
const PAN = /^(individual\s+)?pan(\s*card)?$/i;
const PASSPORT = /^passport(\s*(copy|front|back))?$/i;
const AADHAAR = /^aadha?a?r(\s*card)?$/i;
const AADHAAR_ZIP = /aadha?a?r.*zip/i;

// DSC Individual doc §10 — the set follows the paid variant (Foreign DSC = non-Indian).
export const individualDocumentGroups = (path: IdentityPath): DocumentGroup[] => {
    const photo = { key: 'photo', label: 'Passport Photo', matchers: [PASSPORT_PHOTO] };
    if (path === 'non-indian') {
        return [
            photo,
            { key: 'passport', label: 'Passport', matchers: [PASSPORT] },
            { key: 'secondary', label: 'Voters ID / Drivers License / National Identity Card', matchers: [/voter/i, /driv/i, /national/i] },
        ];
    }
    return [
        photo,
        { key: 'pan', label: 'PAN', matchers: [PAN] },
        { key: 'aadhaar', label: 'Aadhaar / Aadhaar Zip', matchers: [AADHAAR, AADHAAR_ZIP] },
    ];
};

// IndiaFilings' DSC Company requirements: Bank Statement or GST always; Partnership (not LLP) adds
// the deed, Proprietorship nothing more, every other or unknown entity the Incorporation Certificate.
// Other papers they list (Board Resolution, Company PAN, ...) stay uploadable but optional.
export const companyDocumentGroups = (entityType: string): DocumentGroup[] => {
    const entity = entityType.toLowerCase();
    const groups: DocumentGroup[] = [
        { key: 'bankOrGst', label: 'Bank Statement / GST Registration Certificate', matchers: [/bank\s*statement/i, /gst/i] },
    ];
    const isLlp = /llp|limited liability/.test(entity);
    if (!isLlp && /partnership/.test(entity)) {
        groups.push({ key: 'deed', label: 'Partnership Deed', matchers: [/partnership\s*deed/i] });
    } else if (!/proprietor/.test(entity)) {
        groups.push({ key: 'incorporation', label: 'Incorporation Certificate', matchers: [/incorporation/i] });
    }
    return groups;
};

export interface ResolvedGroup<T> {
    group: DocumentGroup;
    // Doc §10: until one is uploaded every option is listed; after that only the uploaded one.
    shown: T[];
    isSatisfied: boolean;
}

export const resolveGroups = <T>(
    groups: DocumentGroup[],
    docs: T[],
    nameOf: (doc: T) => string,
    isUploaded: (doc: T) => boolean
): ResolvedGroup<T>[] =>
    groups.map((group) => {
        const candidates = docs.filter((doc) => group.matchers.some((matcher) => matcher.test(nameOf(doc).trim())));
        const uploaded = candidates.filter(isUploaded);
        return { group, shown: uploaded.length > 0 ? uploaded : candidates, isSatisfied: uploaded.length > 0 };
    });
