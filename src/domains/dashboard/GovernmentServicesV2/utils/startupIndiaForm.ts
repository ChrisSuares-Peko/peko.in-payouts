import { STARTUP_INDIA_INDUSTRIES } from './startupIndiaIndustries';
import { VendorDirector, VendorServiceDocument } from '../apis';
import { PersonKycDocument } from '../apis/startupIndia';
import { StartupIndiaFormValues } from '../types/startupIndia';

export const STARTUP_INDIA_STEP_TITLES = ['Form 1', 'Form 2', 'Review & Submit'];

export const FORM_1_STEP = 0;
export const FORM_2_STEP = 1;
export const REVIEW_STEP = 2;

export const MAX_CATEGORIES = 5;

// Not sent — the vendor payload has no country key. Shown fixed, as in the doc's Figure 2.
export const STARTUP_INDIA_COUNTRY = 'INDIA';

const toOptions = (items: string[]) => items.map((item) => ({ label: item, value: item }));

export const STAGE_OPTIONS = toOptions(['Ideation', 'Validation', 'Early traction', 'Scaling']);

export const CATEGORY_OPTIONS = toOptions([
    'Governments',
    'Hyperlocal',
    'Discovery',
    'Location Based Services',
    'Manufacturing',
    'Marketplace',
    'Mobile',
    'Offline',
    'Online Aggregator',
    'Peer to Peer',
    'Platform',
    'Consulting',
    'Consumer Internet',
    'Engineering',
    'E-commerce',
    'Others',
    'Rental',
    'Enterprise Mobility',
    'Research',
    'Sharing Economy',
    'Social Enterprise',
    'SaaS',
    'Subscription Commerce',
]);

// A saved draft can hold a label no longer in the catalogue; keep it selectable so it still shows.
const withSaved = (items: string[], saved: string) => toOptions(saved && !items.includes(saved) ? [saved, ...items] : items);

export const industryOptions = (savedIndustry: string) => withSaved(Object.keys(STARTUP_INDIA_INDUSTRIES), savedIndustry);

export const sectorOptions = (industry: string, savedSector: string) =>
    industry ? withSaved(STARTUP_INDIA_INDUSTRIES[industry] ?? [], savedSector) : [];

// Doc §5 Step 2. Exact match so "Director and Shareholder" stays allowed.
const BLOCKED_AUTHORIZED_ROLES = ['witness', 'nominee', 'shareholder', 'representative', 'employee'];

export const blockedAuthorizedRole = (relationship?: string): string | null => {
    const role = (relationship ?? '').trim().toLowerCase();
    return BLOCKED_AUTHORIZED_ROLES.includes(role) ? role : null;
};

// Doc §8 constitution proof is the only forced business paper. The rest stay optional, as in
// Business Registration: the vendor's list also carries papers they produce during filing.
const INCORPORATION_CERTIFICATE = /incorporation\s+certificate|certificate\s+of\s+incorporation/i;
const REGISTER_OF_FIRM = /regist(er|ration)\s+of\s+firm/i;

// Company-style entities, also in the short forms a business record may carry ("Pvt Ltd", "OPC").
// Checked before partnership: "Limited Liability Partnership" contains "partnership".
const INCORPORATED_ENTITY =
    /company|\bllp\b|limited liability|subsidiary|private limited|public limited|\bpvt\b|\bltd\b|\bopc\b|one person|section\s*8|nidhi|producer/i;

const requiredConstitutionProof = (entityType: string): RegExp | null => {
    if (INCORPORATED_ENTITY.test(entityType)) return INCORPORATION_CERTIFICATE;
    if (/partnership/i.test(entityType)) return REGISTER_OF_FIRM;
    return null;
};

export const isDocumentRequired = (doc: VendorServiceDocument, entityType: string): boolean =>
    requiredConstitutionProof(entityType)?.test(doc.doc_name) ?? false;

// Passport-only with no PAN also counts, in case the vendor record lacks a citizenship.
const isForeignPerson = (person: VendorDirector) =>
    (Boolean(person.citizenship) && !/india/i.test(person.citizenship ?? '')) || (Boolean(person.passport_number) && !person.pan);

// Business Registration's INDIAN_ONLY_DOC — never asked of a foreign national, whatever kyc-status marks mandatory.
const INDIAN_ONLY_DOC = /^pan$|aadha|voter/i;

// mandatory=1 rows only, PAN for Indian citizens and Passport for foreign ones (always, if listed).
export const requiredPersonDocuments = (documents: PersonKycDocument[], person: VendorDirector) => {
    const isForeign = isForeignPerson(person);
    return documents.filter((doc) => {
        if (doc.documentType === 'Passport') return isForeign;
        if (isForeign && INDIAN_ONLY_DOC.test(doc.documentType)) return false;
        return doc.mandatory === 1;
    });
};

export const verificationText = (authorizedPerson: string) =>
    `I, ${authorizedPerson}, solemnly affirm and declare that the information submitted herein is authentic, accurate, and complete to the best of my knowledge and belief. This document, prepared on the basis of the provided information, is intended for submission to the relevant regulatory authorities. I confirm that I have thoroughly reviewed and understood all the contents of this document prior to its filing.`;

export const FORM_1_FIELDS: (keyof StartupIndiaFormValues)[] = [
    'businessApplicationId',
    'salutation',
    'authorizedPersonId',
    'emailId',
    'mobileNumber',
    'stage',
    'numberOfEmployees',
    'industry',
    'sector',
    'categories',
    'aboutCompany',
    'websiteLink',
];

export const EMPTY_STARTUP_INDIA_VALUES: StartupIndiaFormValues = {
    businessApplicationId: '',
    entityType: '',
    salutation: '',
    authorizedPersonId: '',
    authorizedPerson: '',
    emailId: '',
    mobileNumber: '',
    stage: '',
    numberOfEmployees: '',
    industry: '',
    sector: '',
    categories: [],
    aboutCompany: '',
    websiteLink: '',
    whoWeAre: '',
    problemStatement: '',
    solution: '',
    uniqueness: '',
    revenueGrowth: '',
};
