import { trademarkApplicantDetailsSchema, trademarkDetailsSchema } from '../schema';
import { ApplicantDetailsValues } from '../types';

// Shared by TrademarkRegistrationForm.tsx and its useTrademarkApplicationData/
// useTrademarkFormActions hooks — kept here (not in the page) so neither hook
// needs to import from the page component.

export const STEP_TITLES = [
    'Applicant Details',
    'Trademark Details',
    'Logo Upload',
    'Review & Submit',
];

// One schema per data-entry step, matched to currentStep via Formik's validationSchema prop.
// Logo Upload/Preview have nothing required to validate.
export const STEP_VALIDATION_SCHEMAS = [
    trademarkApplicantDetailsSchema,
    trademarkDetailsSchema,
    undefined,
    undefined,
];

export const isIndividualEntity = (constitution?: string) => (constitution ?? '').trim().toLowerCase() === 'individual';

// WIPO Nice Classification runs 1–45; doc §24 auto-fills one but the corporate can override it.
// Shared with Trademark Protection's own Class field (TrademarkProtectionSubscriptionStep.tsx) — same
// classification, same options, kept in one place rather than duplicated per form.
export const TRADEMARK_CLASS_OPTIONS = Array.from({ length: 45 }, (_, i) => ({
    label: String(i + 1),
    value: String(i + 1),
}));

export const EMPTY_VALUES: ApplicantDetailsValues = {
    trademarkOwner: '',
    entityType: '',
    salutation: '',
    authorizedPerson: '',
    address: '',
    pincode: '',
    state: '',
    district: '',
    country: '',
    city: '',
    mainGoodsOrService: '',
    trademarkClass: '',
    description: [],
    brand: '',
    language: '',
    transliterationOfMark: '',
    translationOfMark: '',
    trademarkInUse: false,
    usedSince: '',
    usedSinceDisplay: '',
    associatedMarks: '',
    logo: null,
    logoFormat: undefined,
};
