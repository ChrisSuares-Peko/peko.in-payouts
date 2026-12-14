import { GstAmendmentValues } from '../types';

// Shared by GstAmendmentForm.tsx and its useAmendmentApplicationData hook — kept here (not in the
// page) for the same no-import-cycle reason as utils/gstForm.ts and utils/gstCancellationForm.ts.


export const isGstAmendmentService = (serviceName?: string | null) =>
    (serviceName ?? '').toLowerCase().includes('revocation');

export const AMENDMENT_STEP_TITLES = ['Amendment Details', 'Review & Submit'];

// The only 2 options the docx's screenshot shows (§A1/§H) — not inventing beyond the source
// material, same convention as Cancellation's own options lists.
export const AMENDMENT_TYPE_OPTIONS = [
    { label: 'Business Activity Change', value: 'Business Activity Change' },
    { label: 'APOB Address Change', value: 'APOB Address Change' },
];

export const BUSINESS_ACTIVITY_CHANGE = 'Business Activity Change';
export const APOB_ADDRESS_CHANGE = 'APOB Address Change';

// Same 6-option salutation list every other GovernmentServicesV2 GST form uses
// (utils/gstForm.ts's GST_SALUTATION_OPTIONS / utils/gstCancellationForm.ts's
// CANCELLATION_SALUTATION_OPTIONS) — kept as its own copy for the same reasons those two are.
export const AMENDMENT_SALUTATION_OPTIONS = ['Mr.', 'Mrs.', 'Dr.', 'Ms.', 'Miss.', 'Prof.'].map(
    option => ({ label: option, value: option })
);

export const EMPTY_AMENDMENT_VALUES: GstAmendmentValues = {
    selectedVendorBusinessId: '',
    salutation: '',
    selectedDirectorId: '',
    authorizedPerson: '',
    gstin: '',
    gstUserId: '',
    gstPassword: '',
    amendmentTypes: [],
    reasonForAmendment: '',
    natureOfBusinessActivity: [],
    hsnItems: [],
    additionalPlaceOfAddress: '',
    currentStep: 0,
};
