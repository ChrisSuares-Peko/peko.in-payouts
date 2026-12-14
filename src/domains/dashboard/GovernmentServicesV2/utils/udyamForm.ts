import { buildUdyamFormOneSchema, udyamFormThreeSchema, udyamFormTwoSchema } from '../schema';
import { UdyamAddress, UdyamNicCode, UdyamValues } from '../types';

// Named for what each step collects. The doc's own stepper reads "Form 1/2/3" (Figures 1-3),
// but that tells the user nothing — these match the Trademark stepper's labelling instead.
export const UDYAM_STEP_TITLES = ['Enterprise Details', 'Address Details', 'Activity & Employees', 'Preview'];

// One schema per step, matched to currentStep. Step 2's unit-block rules key off the Plant /
// Unit checkbox from inside the schema itself (see udyamFormTwoSchema).
// Preview adds no fields of its own — it re-shows what the three steps collected, gated by a
// confirmation checkbox, so it reuses the last step's schema. Step 1's shape depends on whether
// the vendor supplied the business's bank record, hence a builder rather than a constant.
export const buildUdyamStepSchemas = (requireBank: boolean) => [
    buildUdyamFormOneSchema(requireBank),
    udyamFormTwoSchema,
    udyamFormThreeSchema,
    udyamFormThreeSchema,
];

// Doc §6.5's list, same six as every other registration form in this series.
export const UDYAM_SALUTATION_OPTIONS = [
    { label: 'Mr.', value: 'Mr.' },
    { label: 'Mrs.', value: 'Mrs.' },
    { label: 'Dr.', value: 'Dr.' },
    { label: 'Ms.', value: 'Ms.' },
    { label: 'Miss.', value: 'Miss.' },
    { label: 'Prof.', value: 'Prof.' },
];

// The Udyam portal's own organisation-type list — not the vendor's business-entity list the
// pre-payment form uses. The Smart Form wants these as "<n>-<label>"; the codes live in the
// purchase payload builder. Their sample's "2-Hindu Undivided Family" matches this ordering.
export const ORGANISATION_TYPE_OPTIONS = [
    'Proprietary',
    'Hindu Undivided Family',
    'Partnership',
    'Co-Operative',
    'Private Limited Company',
    'Public Limited Company',
    'Self Help Group',
    'Limited Liability Partnership',
    'Society',
    'Trust',
    'Others',
].map((label) => ({ label, value: label }));

// Pre-payment entity type -> Udyam organisation type. Only unambiguous matches; anything else
// (OPC, Section 8, Nidhi, Producer, Indian Subsidiary) is left for the user to pick.
const ENTITY_TO_ORGANISATION_TYPE: Record<string, string> = {
    Proprietorship: 'Proprietary',
    Partnership: 'Partnership',
    'Partnership Firm': 'Partnership',
    'Private Limited Company': 'Private Limited Company',
    'Public Limited Company': 'Public Limited Company',
    'Limited Liability Partnership': 'Limited Liability Partnership',
    Trust: 'Trust',
};

// A value already on the Udyam list is kept; an entity type is mapped; anything else is blank.
export const toOrganisationType = (value?: string) => {
    const v = (value ?? '').trim();
    if (ORGANISATION_TYPE_OPTIONS.some((o) => o.value === v)) return v;
    return ENTITY_TO_ORGANISATION_TYPE[v] ?? '';
};

// Vendor people records may carry "Mr" without the dot.
export const matchSalutation = (value?: string) => {
    const key = (value ?? '').replace(/\./g, '').trim().toLowerCase();
    return key ? UDYAM_SALUTATION_OPTIONS.find((o) => o.value.replace(/\./g, '').toLowerCase() === key)?.value ?? '' : '';
};

export const GENDER_OPTIONS = [
    { label: 'Male', value: 'Male' },
    { label: 'Female', value: 'Female' },
    { label: 'Transgender', value: 'Transgender' },
];

// Labels only; the BE maps each to IndiaFilings' "<code>-<label>" value.
export const SOCIAL_CATEGORY_OPTIONS = ['General', 'SC', 'ST', 'OBC'].map((label) => ({ label, value: label }));

export const GSTIN_OPTIONS = ['Yes', 'No', 'Exempted'].map((label) => ({ label, value: label }));

export const PREVIOUS_REGISTRATION_OPTIONS = ['N/A', 'EM-II', 'Previous UAM'].map((label) => ({ label, value: label }));

export const EMPTY_NIC_CODE: UdyamNicCode = { activity: '', nic2: '', nic4: '', nic5: '' };

// Drafts saved before multi-NIC hold one code in flat fields; they become the first row.
export const nicCodesFromDraft = (draft?: object): UdyamNicCode[] => {
    const saved = (draft ?? {}) as Record<string, unknown>;
    if (Array.isArray(saved.nicCodes) && saved.nicCodes.length) return saved.nicCodes as UdyamNicCode[];
    const legacy = {
        activity: String(saved.nicActivity ?? ''),
        nic2: String(saved.nic2DigitCode ?? ''),
        nic4: String(saved.nic4DigitCode ?? ''),
        nic5: String(saved.nic5DigitCode ?? ''),
    };
    return legacy.activity ? [legacy] : [{ ...EMPTY_NIC_CODE }];
};

const YES_NO_OPTIONS = [
    { label: 'Yes', value: 'Yes' },
    { label: 'No', value: 'No' },
];

export const DIVYANG_OPTIONS = YES_NO_OPTIONS;

// The Bank Account Update API's account_type values.
export const ACCOUNT_TYPE_OPTIONS = [
    { label: 'Savings', value: 'SAVINGS' },
    { label: 'Current', value: 'CURRENT' },
];
export const COMMENCED_OPERATIONS_OPTIONS = YES_NO_OPTIONS;

// Doc §10.2 — digits and symbols are stripped as the user types, leading spaces removed, and
// runs of spaces collapsed to one. Applied on change, not only on submit.
export const sanitiseAadhaarName = (value: string) =>
    value.replace(/[^a-zA-Z\s]/g, '').replace(/^\s+/, '').replace(/\s{2,}/g, ' ');

// Doc §7 — non-digits removed, only the first 12 kept.
export const sanitiseAadhaarNumber = (value: string) => value.replace(/\D/g, '').slice(0, 12);

const EMPTY_ADDRESS: UdyamAddress = {
    flatDoorNo: '',
    buildingName: '',
    villageTown: '',
    block: '',
    roadStreet: '',
    city: '',
    state: '',
    district: '',
    pinCode: '',
};

export const EMPTY_UDYAM_VALUES: UdyamValues = {
    companyName: '',
    salutation: '',
    authorisedPersonId: '',
    authorisedPerson: '',
    authorisedPersonDob: '',
    nameAsPerAadhaar: '',
    businessActivity: '',
    wdv: '',
    exclusionCost: '',
    totalTurnover: '',
    organisationType: '',
    mobile: '',
    email: '',
    gender: '',
    divyang: '',
    pan: '',
    incorporationDate: '',
    socialCategory: '',
    gstin: '',
    previousRegistration: '',
    previousRegistrationNumber: '',
    businessAddress: { ...EMPTY_ADDRESS },
    plantSameAsBusinessAddress: false,
    unitName: '',
    unitAddress: { ...EMPTY_ADDRESS },
    commencementDate: '',
    commencedOperations: '',
    majorActivity: '',
    nicCodes: [{ ...EMPTY_NIC_CODE }],
    maleEmployees: '',
    femaleEmployees: '',
    otherEmployees: '',
    aadhaarNumber: '',
    bank: { accountName: '', accountType: '', bankName: '', bankAccountNumber: '', ifscCode: '' },
};

// Marked touched on a failed Continue — nested address blocks are handled by Formik itself once
// their own keys are listed, so only the flat Form 1 / Form 3 fields need naming here.
export const UDYAM_STEP_FIELD_NAMES: string[][] = [
    [
        'companyName', 'salutation', 'authorisedPersonId', 'nameAsPerAadhaar', 'businessActivity',
        'wdv', 'exclusionCost', 'totalTurnover', 'organisationType', 'mobile', 'email', 'gender', 'divyang',
        'pan', 'incorporationDate', 'socialCategory', 'gstin', 'previousRegistration', 'previousRegistrationNumber',
        'bank',
    ],
    ['unitName'],
    // NIC rows are marked per row in touchedForStep.
    ['commencementDate', 'commencedOperations', 'majorActivity', 'maleEmployees', 'femaleEmployees', 'otherEmployees'],
    // Preview has no inputs of its own.
    [],
];
