import { PtApplicationValues } from '../types';
import { NATURE_OF_BUSINESS_ACTIVITY_OPTIONS } from './gstForm';
import { relationshipOptionsForEntityType } from './vendorDirector';

// IndiaFilings' vendor service_id for Professional Tax Registration (Professional-Tax-
// Registration.pdf §Document title table, "Service reference: Service ID 31") — distinct from
// Peko's own local catalog id (serviceEndpointMap's `2: 'pt-registration'` in utils/index.ts),
// same distinction GST_REGISTRATION_SERVICE_ID/local id 1 already draws.
export const PT_REGISTRATION_SERVICE_ID = 31;

export const isPtRegistrationService = (serviceId?: number | null) =>
    serviceId === PT_REGISTRATION_SERVICE_ID;

export const PT_STEP_TITLES = ['Main', 'Documents', 'Review & Submit'];

// §Nature of business activity — selection behaviour lists 9 options as "visible in Figure 3... the
// list continues below the fold", calling out that these 9 are "not a claim that nothing else
// exists". The 9 named are the first 9 of GST Registration's own confirmed 14-option vendor list
// (utils/gstForm.ts) — same vendor, so reused here rather than re-declared, instead of guessing at
// the remaining below-the-fold options this report doesn't name.
export const PT_NATURE_OF_BUSINESS_ACTIVITY_OPTIONS = NATURE_OF_BUSINESS_ACTIVITY_OPTIONS;

// §6 — Professional Tax Certificate Type. Confirmed via the vendor's own Smart Form payload
// (professtioanl_tax_registration_payload1.json — "dropdown values: pt_certificate_type:
// [ptrc, ptec, both]"), lower-case values sent straight through as pt_certificate_type
// (purchase/controllers/corporate/govtServicesPtV2.js's resolvePtCertificateType also
// lower-cases defensively).
export const PT_CERTIFICATE_TYPE_OPTIONS = [
    { label: 'PTEC — Professional Tax Enrollment Certificate', value: 'ptec' },
    { label: 'PTRC — Professional Tax Registration Certificate', value: 'ptrc' },
    { label: 'Both — PTEC and PTRC', value: 'both' },
];

// §6.1 — Category type (Chennai-only). The 4 options are the only part of that cascade the doc
// actually confirms; "the sub-type list depends on the type" without naming any sub-type values, so
// categorySubType is left a free-text field in PtChennaiFields.tsx rather than a fabricated dropdown.
export const PT_CHENNAI_CATEGORY_TYPE_OPTIONS = [
    'Central Government',
    'Private Establishment',
    'Individual',
    'State Government',
].map(option => ({ label: option, value: option }));

export const PT_PROPERTY_TAX_AVAILABLE_OPTIONS = [
    { label: 'Yes', value: 'yes' },
    { label: 'No', value: 'no' },
];

// §10.2 — constitution paper required before filing, by entity type. `null` means no constitution
// deed is demanded (Proprietorship/Individual/Body of Individuals — only business place proof
// applies). Keyed the same way utils/vendorDirector.ts's ALLOWED_RELATIONSHIP_ROLES_BY_ENTITY_TYPE
// is (business.constitution's own values), case-insensitively matched by
// ptConstitutionDocumentForEntityType below. An entity type this map doesn't recognise "falls
// open" (no constitution doc demanded) rather than silently blocking Continue — same default ESI/PF's
// getEsiRequiredDocuments/getPfRequiredDocuments use for an unmapped entity type.
const PT_CONSTITUTION_DOCUMENT_BY_ENTITY_TYPE: Record<string, string | null> = {
    proprietorship: null,
    individual: null,
    'body of individuals': null,
    partnership: 'Partnership Deed',
    'partnership firm': 'Partnership Deed',
    trust: 'Trust Deed',
    society: 'Trust Deed',
    club: 'Trust Deed',
    'association of persons': 'Trust Deed',
    'hindu undivided family': 'HUF Deed',
    'private limited company': 'Incorporation Certificate',
    'public limited company': 'Incorporation Certificate',
    'limited liability partnership': 'Incorporation Certificate',
    'one person company': 'Incorporation Certificate',
    'section 8 company': 'Incorporation Certificate',
    'nidhi company': 'Incorporation Certificate',
    'producer company': 'Incorporation Certificate',
    'indian subsidiary': 'Incorporation Certificate',
};

const normalizePtMatch = (value?: string | null): string => (value ?? '').trim().toLowerCase();

export const ptConstitutionDocumentForEntityType = (entityType?: string | null): string | null => {
    const key = normalizePtMatch(entityType);
    return key in PT_CONSTITUTION_DOCUMENT_BY_ENTITY_TYPE
        ? PT_CONSTITUTION_DOCUMENT_BY_ENTITY_TYPE[key]
        : null;
};

// §10.2 — "Business place proof is satisfied by one of the address-proof options configured for
// the service, such as a recent utility bill, a rental agreement, or a legal ownership document."
// Property Tax Receipt is the one of these confirmed as its own row on the Document tab (§10.1);
// the other three reuse GST Registration's own confirmed service-79 address-proof doc names
// (utils/gstForm.ts's GST_DOCUMENT_TYPES) — same vendor, same "utility bill / rental agreement /
// legal ownership document" concept the doc describes — rather than inventing new ones. Matching
// is against whatever doc_name the vendor's live service-documents list actually returns, so if the
// real PT checklist differs, this just fails to find a match (falls back to Property Tax Receipt
// alone) instead of breaking.
export const PT_BUSINESS_PLACE_PROOF_DOC_NAMES = [
    'Property Tax Receipt',
    'Electricity Bill',
    'Telephone Bill',
    'Lease - Rent Agreement',
    'Legal Ownership Document',
];

// §8 — relationships the Authorized Person picker must refuse: "A witness, nominee, shareholder,
// representative, or employee cannot be chosen... Director and Shareholder... is allowed because it
// is not the shareholder role on its own." So only an exact (standalone) match is excluded — a
// compound relationship like "Director and Shareholder" or "Partner and Representative" survives.
const PT_REFUSED_AUTHORIZED_PERSON_RELATIONSHIPS = [
    'witness',
    'nominee',
    'shareholder',
    'representative',
    'employee',
];

export const ptIsRefusedAuthorizedPersonRelationship = (relationship?: string | null) =>
    PT_REFUSED_AUTHORIZED_PERSON_RELATIONSHIPS.includes(normalizePtMatch(relationship));

// Same vendor-director relationship list GST Cancellation/Amendment use for Add Director, narrowed
// to exclude the roles §8 refuses — so a newly-added director can never be saved with a relationship
// the picker would then immediately have to refuse.
export const ptRelationshipOptionsForEntityType = (entityType: string) =>
    relationshipOptionsForEntityType(entityType).filter(
        option => !ptIsRefusedAuthorizedPersonRelationship(option.value)
    );

export const isPtChennaiDistrict = (district?: string | null) =>
    normalizePtMatch(district) === 'chennai';

// §12 — "Chennai-only values are cleared before the draft is stored... so they cannot leak into
// another region's application." Applied right before every save, not just on district change,
// since the loaded district can only be known once the business profile has resolved.
export const clearPtChennaiFields = (
    values: PtApplicationValues,
    isChennai: boolean
): PtApplicationValues =>
    isChennai
        ? values
        : {
              ...values,
              propertyTaxNumberAvailable: '',
              propertyTaxNumber: '',
              doorNo: '',
              zone: '',
              wardOrDivision: '',
              area: '',
              locality: '',
              street: '',
              chennaiPincode: '',
              categoryType: '',
              categorySubType: '',
              dateOfCommencement: '',
              halfYearlyGrossIncome: '',
          };

export const EMPTY_PT_VALUES: PtApplicationValues = {
    certificateType: '',
    salutation: '',
    selectedDirectorId: '',
    authorizedPerson: '',
    mobileNumber: '',
    natureOfBusinessActivity: [],
    femaleEmployeesCount: '',
    maleEmployeesCount: '',
    propertyTaxNumberAvailable: '',
    propertyTaxNumber: '',
    doorNo: '',
    zone: '',
    wardOrDivision: '',
    area: '',
    locality: '',
    street: '',
    chennaiPincode: '',
    categoryType: '',
    categorySubType: '',
    dateOfCommencement: '',
    halfYearlyGrossIncome: '',
    documents: {},
    filingConfirmed: false,
};
