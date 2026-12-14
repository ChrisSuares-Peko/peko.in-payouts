import { FssaiApplicantDetailsValues } from '../types';


export const FSSAI_STEP_TITLES = ['Business Info', 'Address Info', 'Documents', 'Review & Submit'];

const FSSAI_REQUIRED_DOCUMENTS_BY_ENTITY_TYPE: Record<string, string[]> = {
    proprietorship: ['Business Place Proof'],
    individual: ['Business Place Proof'],
    'body of individuals': ['Business Place Proof'],
    partnership: ['Partnership Deed', 'Business Place Proof'],
    'partnership firm': ['Partnership Deed', 'Business Place Proof'],
    trust: ['Trust Deed', 'Business Place Proof'],
    society: ['Trust Deed', 'Business Place Proof'],
    club: ['Trust Deed', 'Business Place Proof'],
    'association of persons': ['Trust Deed', 'Business Place Proof'],
    huf: ['HUF Deed', 'Business Place Proof'],
    'hindu undivided family': ['HUF Deed', 'Business Place Proof'],
    'private limited company': ['Incorporation Certificate', 'Business Place Proof'],
    'public limited company': ['Incorporation Certificate', 'Business Place Proof'],
    'limited liability partnership': ['Incorporation Certificate', 'Business Place Proof'],
    'one person company': ['Incorporation Certificate', 'Business Place Proof'],
    'section 8 company': ['Incorporation Certificate', 'Business Place Proof'],
    'indian subsidiary': ['Incorporation Certificate', 'Business Place Proof'],
    'nidhi company': ['Incorporation Certificate', 'Business Place Proof'],
    'producer company': ['Incorporation Certificate', 'Business Place Proof'],
};

const FSSAI_DOC_NAME_SYNONYMS: Record<string, string[]> = {
    'business place proof': ['Utility Bill', 'Rental Agreement', 'Legal Ownership Document'],
};

const normalizeFssaiDocMatch = (value?: string | null): string => (value ?? '').trim().toLowerCase();

export const getFssaiRequiredDocuments = <T extends { doc_name: string }>(
    documents: T[],
    entityType?: string | null
): T[] => {
    const required = FSSAI_REQUIRED_DOCUMENTS_BY_ENTITY_TYPE[normalizeFssaiDocMatch(entityType)];
    if (!required) return documents;
    const requiredNames = new Set(
        required.flatMap((label) => (FSSAI_DOC_NAME_SYNONYMS[normalizeFssaiDocMatch(label)] ?? [label]).map(normalizeFssaiDocMatch))
    );

    return documents.filter((doc) => requiredNames.has(normalizeFssaiDocMatch(doc.doc_name)));
};

// "Business Place Proof" is one requirement satisfied by any one of its 3 catalog synonyms
// (Utility Bill / Rental Agreement / Legal Ownership Document) — not all 3 at once. Used by
// FssaiDocumentsStep to render them as a single "upload any one" group, and by
// FssaiRegistrationForm's missing-doc check to treat the group as satisfied once any one of
// them has a docUrl.
const FSSAI_ADDRESS_PROOF_DOC_NAMES = new Set(
    FSSAI_DOC_NAME_SYNONYMS['business place proof'].map(normalizeFssaiDocMatch)
);

export const isFssaiAddressProofDocument = (docName: string): boolean =>
    FSSAI_ADDRESS_PROOF_DOC_NAMES.has(normalizeFssaiDocMatch(docName));

export const SALUTATION_OPTIONS = [
    { label: 'Mr.', value: 'Mr.' },
    { label: 'Mrs.', value: 'Mrs.' },
    { label: 'Dr.', value: 'Dr.' },
    { label: 'Ms.', value: 'Ms.' },
    { label: 'Miss.', value: 'Miss.' },
    { label: 'Prof.', value: 'Prof.' },
];

export const FILING_METHOD_OPTIONS = [
    { label: 'Online', value: 'Online' },
    { label: 'Tatkal', value: 'Tatkal' },
];

export const NUMBER_OF_YEARS_OPTIONS = [1, 2, 3].map((n) => ({ label: String(n), value: String(n) }));

// Doc §8 Step 2 — roles that cannot be selected as authorised person, each with its own toast.
export const BLOCKED_PERSON_ROLE_MESSAGES: Record<string, string> = {
    witness: 'Unable to choose witness as an authorized person',
    nominee: 'Unable to choose nominee as an authorized person',
    shareholder: 'Unable to choose shareholder as an authorized person',
    representative: 'Unable to choose representative as an authorized person',
    employee: 'Unable to choose employee as an authorized person',
};

export const QUALIFICATION_OPTIONS = [
    { label: 'None', value: 'None' },
    { label: 'Primary Education', value: 'Primary Education' },
    { label: 'Secondary Education', value: 'Secondary Education' },
    { label: 'Vocational/Technical Qualification', value: 'Vocational/Technical Qualification' },
    { label: 'Diploma', value: 'Diploma' },
    { label: "Bachelor's Degree", value: "Bachelor's Degree" },
    { label: "Master's Degree", value: "Master's Degree" },
    { label: 'Doctorate or Higher', value: 'Doctorate or Higher' },
    { label: 'Professional Certification/Licensure', value: 'Professional Certification/Licensure' },
    { label: 'Other', value: 'Other' },
];

export const OCCUPATION_OPTIONS = [
    { label: 'Business Owner', value: 'Business Owner' },
    { label: 'Professional', value: 'Professional' },
    { label: 'Government Employee', value: 'Government Employee' },
    { label: 'Private Sector Employee', value: 'Private Sector Employee' },
    { label: 'Homemaker', value: 'Homemaker' },
    { label: 'Student', value: 'Student' },
    { label: 'Retired', value: 'Retired' },
    { label: 'Unemployed', value: 'Unemployed' },
    { label: 'Other', value: 'Other' },
];

export const PLACE_PROOF_OPTIONS = ['Recent Utility Bill', 'Rental Agreement', 'Legal Ownership Document'];

// Doc §8 Step 2 — role in the business, captured on the person profile since it's what the
// blocked-role rejection actually checks (not itself a doc §6.6 field, but required for that
// rule to have anything to check). Lowercased values for the blocked five match
// BLOCKED_PERSON_ROLE_MESSAGES' keys exactly.
export const RELATIONSHIP_OPTIONS = [
    { label: 'Proprietor', value: 'proprietor' },
    { label: 'Partner', value: 'partner' },
    { label: 'Director', value: 'director' },
    { label: 'Authorized Signatory', value: 'authorized_signatory' },
    { label: 'Witness', value: 'witness' },
    { label: 'Nominee', value: 'nominee' },
    { label: 'Shareholder', value: 'shareholder' },
    { label: 'Representative', value: 'representative' },
    { label: 'Employee', value: 'employee' },
    { label: 'Other', value: 'other' },
];

// Doc §6.3 — the Registration-tier rows this form lists. State/Central Licence rows are a
// different catalogue entirely and are deliberately not included here. Slaughtering units
// appears three times on purpose; Food Vending Establishment's tier genuinely differs from every
// other row — do not merge or invent extra rows (doc's own note).
export interface KindOfBusinessRow {
    id: string;
    type: 'Manufacturing' | 'Trade/Retail' | 'Food services' | 'Central Govt agencies';
    category: string;
    tier: string;
}

export const KIND_OF_BUSINESS_CATALOGUE: KindOfBusinessRow[] = [
    { id: 'dairy-units', type: 'Manufacturing', category: 'Dairy units', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    {
        id: 'vegetable-oil-processing',
        type: 'Manufacturing',
        category: 'Vegetable oil and processing units',
        tier: 'Annual Turnover upto Rs. 1.5Cr',
    },
    {
        id: 'slaughtering-large-animal',
        type: 'Manufacturing',
        category: 'Slaughtering units',
        tier: '1. Large Animal - Annual Turnover upto Rs. 1.5Cr',
    },
    {
        id: 'slaughtering-small-animal',
        type: 'Manufacturing',
        category: 'Slaughtering units',
        tier: '2. Small Animal - Annual Turnover upto Rs. 1.5Cr',
    },
    {
        id: 'slaughtering-poultry',
        type: 'Manufacturing',
        category: 'Slaughtering units',
        tier: '3. Poultry Birds - Annual Turnover upto Rs. 1.5Cr',
    },
    { id: 'meat-processing', type: 'Manufacturing', category: 'Meat processing units', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    { id: 'fish-products', type: 'Manufacturing', category: 'Fish and Fish Products', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    { id: 'general-manufacturing', type: 'Manufacturing', category: 'General Manufacturing', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    {
        id: 'substances-added-to-food',
        type: 'Manufacturing',
        category: 'Substances Added to Food',
        tier: 'Annual Turnover upto Rs. 1.5Cr',
    },
    {
        id: 'storage-except-controlled',
        type: 'Trade/Retail',
        category: 'Storage (Except Controlled Atmosphere and Cold)',
        tier: 'Annual Turnover upto Rs. 1.5Cr',
    },
    { id: 'storage-cold', type: 'Trade/Retail', category: 'Storage (Cold / Refrigerated)', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    {
        id: 'storage-controlled-cold',
        type: 'Trade/Retail',
        category: 'Storage (Controlled Atmosphere + Cold)',
        tier: 'Annual Turnover upto Rs. 1.5Cr',
    },
    { id: 'wholesaler', type: 'Trade/Retail', category: 'Wholesaler', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    { id: 'distributor', type: 'Trade/Retail', category: 'Distributor', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    {
        id: 'transportation',
        type: 'Trade/Retail',
        category: 'Transportation (specialised vehicles / milk tankers and similar)',
        tier: 'Annual Turnover upto Rs. 1.5Cr',
    },
    { id: 'retailer', type: 'Trade/Retail', category: 'Retailer', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    { id: 'food-vending-agencies', type: 'Trade/Retail', category: 'Food Vending Agencies', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    {
        id: 'petty-retailer',
        type: 'Food services',
        category: 'Petty Retailer of snacks/tea shops',
        tier: 'Annual Turnover upto Rs. 1.5Cr',
    },
    {
        id: 'hawker',
        type: 'Food services',
        category: 'Hawker (Itinerant / Mobile food vendor)',
        tier: 'Annual Turnover upto Rs. 1.5Cr',
    },
    { id: 'restaurants', type: 'Food services', category: 'Restaurants', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    {
        id: 'food-vending-establishment',
        type: 'Food services',
        category: 'Food Vending Establishment',
        tier: 'Annual Turnover more than 1.5 Cr',
    },
    { id: 'club-canteen', type: 'Food services', category: 'Club/Canteen', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    { id: 'hotel', type: 'Food services', category: 'Hotel', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    { id: 'mid-day-meal', type: 'Food services', category: 'Mid-Day meal - Canteen', tier: 'Annual Turnover upto Rs. 1.5Cr' },
    {
        id: 'central-govt-catering',
        type: 'Central Govt agencies',
        category: 'Food Catering Services in establishments and units under Central Government Agencies',
        tier: 'Annual Turnover up to Rs. 1.5Cr',
    },
];

// Doc §6.4 — food-product catalogue groups. The actual products (hundreds, searched rather than
// hardcoded) come from Load Food Product Catalogue; the preview's Food Category uses these group
// names, keyed by the numeric prefix the backend will return per selected product.
export const FOOD_CATEGORY_GROUPS: Record<string, string> = {
    '01': 'Dairy products and analogues, excluding products of food category 2.0',
    '02': 'Fats and oils, and fat emulsions',
    '03': 'Edible ices, including sherbet and sorbe',
    '04': 'Fruits and vegetables (including mushrooms and fungi, roots and tubers, fresh pulses and legumes, and aloe vera), seaweeds, and nuts and seeds',
    '05': 'Confectionery',
    '06': 'Cereals and cereal products, derived from cereal grains, from roots and tubers, pulses, legumes and pith or soft core of palm tree, excluding bakery wares of food category 7.0',
    '07': 'Bakery products',
    '08': 'Meat and meat products including poultry',
    '09': 'Fish and fish products, including molluscs, crustaceans, and echinoderms',
    '10': 'Eggs and egg products',
    '11': 'Sweeteners, including honey',
    '12': 'Salts, spices, soups, sauces, salads and protein products',
    '13': 'Foodstuffs intended for particular nutritional uses',
    '14': 'Beverages, excluding dairy products',
    '15': 'Ready-to-eat savouries',
    '16': 'Prepared Foods',
    '18': 'Indian Sweets and Indian Snacks & Savouries products',
    '99': 'Substances added to food',
    '100': 'Standardised Food Product excluding those covered under category 1-14',
    '101': 'Hemp Seeds and Seed Products',
};

export const EMPTY_FSSAI_VALUES: FssaiApplicantDetailsValues = {
    businessApplicationId: '',
    salutation: '',
    entityType: '',
    authorizedPersonId: '',
    authorizedPerson: '',
    kindOfBusinessIds: [],
    foodProductIds: [],
    filingMethod: 'Online',
    numberOfYears: '3',
    pan: '',
    aadhaar: '',
    address: '',
    state: '',
    stateId: '',
    pincode: '',
    district: '',
    districtId: '',
    subDivision: '',
    subDivisionId: '',
    village: '',
    villageId: '',
    documents: {},
};
