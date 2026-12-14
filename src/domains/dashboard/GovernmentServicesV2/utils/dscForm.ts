import { directorDisplayName } from './vendorDirector';
import { VendorBusinessDetail, VendorDirector } from '../apis';
import { DscBusinessSnapshot, DscCompanyValues, DscIndividualValues, DscPersonSnapshot } from '../types/dsc';

export const DSC_STEP_TITLES = ['Application Details', 'Review & Submit'];
export const FORM_STEP = 0;
export const REVIEW_STEP = 1;

// The only two values IndiaFilings accepts; Individual DSC only.
export const FILING_TYPE_OPTIONS = [
    { label: 'PAN', value: 'PAN' },
    { label: 'Aadhaar', value: 'Aadhaar' },
];

// Drives PAN vs Passport, Filing Type, and the document set.
export type IdentityPath = 'indian' | 'non-indian';

// Decided only by the paid catalog variant ("Foreign DSC - Signing [+ Encryption]"), never by
// residency / citizenship (IndiaFilings' DSC payload notes). Mirrors the BE's isForeignDsc.
export const identityPathForVariant = (serviceName?: string | null, variantName?: string | null): IdentityPath =>
    /foreign\s*dsc/i.test(`${serviceName ?? ''} ${variantName ?? ''}`) ? 'non-indian' : 'indian';

// IndiaFilings lists every DSC plan under one service_id. Company shows the Organization and DGFT
// plans, Individual the rest (Individual, Foreign); other services and an empty match keep the list.
// DGFT files as Company, confirmed by IndiaFilings.
const ORGANISATION_VARIANT = /organi[sz]ation|company|dgft/i;

// The plan decides Individual vs Company; without one, the card name ("Digital Signature - Individual").
// Mirrors the BE's isDscIndividual (purchase/utils/dscSmartForm.js).
export const isDscIndividual = (serviceName?: string | null, variantName?: string | null): boolean => {
    const variant = (variantName ?? '').trim();
    return variant ? !ORGANISATION_VARIANT.test(variant) : /individual/i.test(serviceName ?? '');
};

export const filterDscVariants = <T extends { variant_name?: string | null }>(serviceName: string, variants: T[]): T[] => {
    const name = serviceName.toLowerCase();
    if (!name.includes('digital signature') && !/\bdsc\b/.test(name)) return variants;
    const isCompany = !isDscIndividual(serviceName);
    const own = variants.filter((v) => ORGANISATION_VARIANT.test(v.variant_name ?? '') === isCompany);
    return own.length ? own : variants;
};

// Pre-assigned per engagement, never chosen (Individual doc §3, Company doc step 4). Same source
// and default as the BE filing: the paid variant's partner_name / partner_bid.
const CERTIFICATE_AUTHORITIES: Record<string, string> = {
    '1751019427173': 'EMUDHRA LIMITED',
    '1770021549006': 'CARE4SIGN SAFETEC LIMITED',
};
export const DEFAULT_CERTIFICATE_AUTHORITY = 'CARE4SIGN SAFETEC LIMITED';

export const resolveCertificateAuthority = (partnerName?: string | null, partnerBid?: string | number | null) =>
    (partnerName ?? '').trim() || CERTIFICATE_AUTHORITIES[String(partnerBid || '')] || DEFAULT_CERTIFICATE_AUTHORITY;

// Doc §9.1 — Indian path only, but a value saved before the path changed keeps it visible.
export const isFilingTypeVisible = (path: IdentityPath, savedFilingType: string) =>
    path === 'indian' || Boolean(savedFilingType);

export interface DscShippingValues {
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
}

// Doc §9.2 — never typed; rebuilt from the six shipping parts in this order.
export const buildDeliveryAddress = (values: DscShippingValues): string =>
    [values.addressLine1, values.addressLine2, values.city, values.state, values.pincode, values.country]
        .map((part) => part.trim())
        .filter(Boolean)
        .join(', ');

// Company doc §10.2 — YYYY-MM-DD is converted; everything is shown DD-MM-YYYY.
export const normaliseDob = (value?: string | null): string => {
    const raw = (value ?? '').trim();
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
    if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}`;
    return /^0{2}-0{2}-0{4}$|^0{4}-0{2}-0{2}$/.test(raw) ? '' : raw;
};

export const EMPTY_PERSON: DscPersonSnapshot = {
    peopleId: '',
    fullName: '',
    salutation: '',
    dateOfBirth: '',
    mobile: '',
    email: '',
    pan: '',
    passportNumber: '',
    residency: '',
    citizenship: '',
    qualification: '',
    occupation: '',
};

export const personFromDirector = (director: VendorDirector, peopleId: string): DscPersonSnapshot => ({
    peopleId,
    fullName: directorDisplayName(director),
    salutation: director.salutation ?? '',
    dateOfBirth: normaliseDob(director.dob ?? director.date_of_birth),
    mobile: director.mobile ?? '',
    email: director.email ?? '',
    pan: (director.pan ?? '').toUpperCase(),
    passportNumber: director.passport_number ?? '',
    residency: director.residency ?? '',
    citizenship: director.citizenship ?? '',
    qualification: director.qualification ?? '',
    occupation: director.occupation ?? '',
});

// Doc §7.2 / §8.1 (Individual), §6.3 (Company) — profile fields that must be on the person before
// Continue can pass. PAN on the Indian path, Passport on the non-Indian one. Company is always
// Indian — its filing carries signatory_pan only.
export const missingPersonFields = (person: DscPersonSnapshot, path: IdentityPath = 'indian'): string[] => {
    const checks: [string, string][] = [
        ['Salutation', person.salutation],
        ['Name', person.fullName],
        ['Date of Birth', person.dateOfBirth],
        ['Mobile', person.mobile],
        ['Email', person.email],
        ['Qualification', person.qualification],
        ['Occupation', person.occupation],
    ];
    checks.push(path === 'non-indian' ? ['Passport', person.passportNumber] : ['PAN', person.pan]);
    return checks.filter(([, value]) => !value.trim()).map(([label]) => label);
};

// Company doc §10.2 — empty / null / nil / hyphen-only / all-zero parts are skipped, and an empty
// country is treated as INDIA. Proprietorship shows the trade name (§1). Part order follows the
// vendor's business_address (city before area).
const isUsablePart = (part: unknown) => {
    const value = String(part ?? '').trim();
    return Boolean(value) && !/^(null|nil|-+|0+)$/i.test(value);
};

export const businessFromDetail = (business: VendorBusinessDetail | null): DscBusinessSnapshot => {
    if (!business) return { businessName: '', pan: '', entityType: '', registeredAddress: '' };
    const isProprietorship = /proprietor/i.test(business.constitution ?? '');
    const country = isUsablePart(business.country) ? business.country : 'INDIA';
    return {
        businessName: (isProprietorship && business.trade_name) || business.business_name || '',
        pan: (business.pan ?? '').toUpperCase(),
        entityType: business.constitution ?? '',
        registeredAddress: [
            business.address_line1,
            business.address_line2,
            business.city,
            business.business_area,
            business.district,
            business.state,
            business.pincode,
            country,
        ]
            .filter(isUsablePart)
            .map((part) => String(part).trim())
            .join(', '),
    };
};

export const verificationText = (name: string) =>
    `I, ${name}, solemnly affirm and declare that the information submitted herein is authentic, accurate, and complete to the best of my knowledge and belief. This document, prepared on the basis of the provided information, is intended for submission to the relevant regulatory authorities. I confirm that I have thoroughly reviewed and understood all the contents of this document prior to its filing.`;

const EMPTY_SHIPPING = { addressLine1: '', addressLine2: '', city: '', state: '', pincode: '', country: '' };

export const EMPTY_DSC_INDIVIDUAL_VALUES: DscIndividualValues = {
    filingType: '',
    aadhaarNumber: '',
    ...EMPTY_SHIPPING,
    certificateAuthority: '',
    person: EMPTY_PERSON,
};

export const EMPTY_DSC_COMPANY_VALUES: DscCompanyValues = {
    salutation: '',
    authorisedPersonId: '',
    ...EMPTY_SHIPPING,
    certificateAuthority: '',
    business: { businessName: '', pan: '', entityType: '', registeredAddress: '' },
    authorisedPerson: EMPTY_PERSON,
};
