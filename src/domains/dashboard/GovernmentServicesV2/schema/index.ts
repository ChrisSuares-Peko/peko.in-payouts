import * as Yup from 'yup';

const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const mobileRegex = /^[6-9]\d{9}$/;
const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const noLeadingOrTrailingWhitespace = {
    test: 'no-leading-or-trailing-whitespace',
    message: 'Cannot start or end with whitespace',
    testFn: (value?: string) => !value || value === value.trim(),
};

// A real application number is never all zeros (e.g. "00000000000") — the vendor's own TM Search
// lookup isn't a reliable enough gate on its own since it can return a truthy result for malformed
// input, so this catches it before that lookup ever fires.
const notAllZeros = {
    test: 'not-all-zeros',
    message: 'Please enter a valid application number',
    testFn: (value?: string) => !value || !/^0+$/.test(value),
};

// GST Registration — one Authorized Person's own fields (§gstApplicantDetailsSchema below and
// AuthorizedPersonModal both validate against this single definition, so the modal's "Save" and the
// step's own Next can never disagree on what counts as a complete person).
export const gstAuthorizedPersonSchema = Yup.object().shape({
    salutation: Yup.string().required('Please select a salutation'),
    fullName: Yup.string()
        .test(
            noLeadingOrTrailingWhitespace.test,
            'Name cannot start or end with a blank space',
            noLeadingOrTrailingWhitespace.testFn
        )
        .required('Please enter the full name'),
    pan: Yup.string()
        .matches(panRegex, 'Please enter a valid PAN (e.g., ABCDE1234F)')
        .required('PAN Number is required'),
    dob: Yup.string().required('Please enter the date of birth'),
    mobile: Yup.string()
        .matches(mobileRegex, 'Please enter a valid 10-digit mobile number starting with 6–9')
        .required('Mobile Number is required'),
    email: Yup.string().email('Please enter a valid email address').required('Email is required'),
    relationship: Yup.string().required('Please select a relationship'),
});

export const profileDetailsSchema = Yup.object().shape({
    legalBusinessName: Yup.string()
        .test(
            noLeadingOrTrailingWhitespace.test,
            'Legal Business Name cannot start or end with a blank space',
            noLeadingOrTrailingWhitespace.testFn
        )
        .min(3, 'Legal Business Name must be at least 3 characters')
        .max(200, 'Maximum 200 characters are allowed')
        .required('Please enter legal business name'),
    stateOfRegistration: Yup.string().required('Please select state of registration'),
    name: Yup.string()
        .test(
            noLeadingOrTrailingWhitespace.test,
            'Name cannot start or end with a blank space',
            noLeadingOrTrailingWhitespace.testFn
        )
        .matches(/^[a-zA-Z\s]+$/, 'Name must contain only alphabets and spaces')
        .min(3, 'Name must be at least 3 characters')
        .max(100, 'Maximum 100 characters are allowed')
        .required('Please enter name'),
    email: Yup.string().email('Please enter a valid email address').required('Please enter email'),
    phoneNumber: Yup.string()
        .matches(mobileRegex, 'Please enter a valid 10-digit mobile number starting with 6–9')
        .required('Please enter phone number'),
    pan: Yup.string()
        .matches(panRegex, 'Please enter a valid PAN (e.g., ABCDE1234F)')
        .required('Please enter PAN'),
    entityType: Yup.string().required('Please select entity type'),
});

export type ProfileDetailsValues = Yup.InferType<typeof profileDetailsSchema>;

// Trademark Protection (Service ID 560) — collected alongside the picked eligible business, in
// place of profileDetailsSchema's own fields (see ServiceDetail.tsx's conditional rendering).
export const trademarkProtectionFieldsSchema = Yup.object().shape({
    selectedBusinessId: Yup.string().required('Please select a business'),
    applicationNumber: Yup.string().required('Please enter the application number'),
    trademarkClass: Yup.string().required('Please select the class'),
    brand: Yup.string().required('Please enter the brand'),
    subscriptionStartMonth: Yup.string().required('Please select the start month'),
});

const indianPincodeRegex = /^[1-9]\d{5}$/;
const containsLetterRegex = /[a-zA-Z]/;

const nameOnlyRegex = /^[a-zA-Z\s]+$/;

const noLongRepeatedCharRegex = /^(?!.*(.)\1{4,}).*$/;

// Applicant Details (step 1). Address/PIN/State/District/Country are normally prefilled from the
// selected business, but the fields themselves are editable (not read-only), so they still need
// their own format checks rather than relying on that prefill.
export const trademarkApplicantDetailsSchema = Yup.object().shape({
    trademarkOwner: Yup.string().required('Please select the Trademark Owner'),
    entityType: Yup.string().required('Please enter the entity type'),
    salutation: Yup.string().required('Please select a salutation'),
    authorizedPerson: Yup.string()
        .test(
            noLeadingOrTrailingWhitespace.test,
            'Authorized Person cannot start or end with a blank space',
            noLeadingOrTrailingWhitespace.testFn
        )
        .matches(nameOnlyRegex, 'Please enter a valid name')
        .required('Please enter the authorized person'),
    address: Yup.string()
        .matches(containsLetterRegex, 'Please enter a valid address')
        .matches(noLongRepeatedCharRegex, 'Please enter a valid address')
        .required('Please enter the address'),
    pincode: Yup.string()
        .matches(indianPincodeRegex, 'Please enter a valid 6-digit PIN code')
        .required('Please enter the PIN code'),
    state: Yup.string()
        .matches(nameOnlyRegex, 'Please enter a valid state')
        .required('Please enter the state'),
    district: Yup.string()
        .matches(nameOnlyRegex, 'Please enter a valid district')
        .required('Please enter the district'),
    country: Yup.string()
        .matches(nameOnlyRegex, 'Please enter a valid country')
        .required('Please enter the country'),
});

export type TrademarkApplicantDetailsValues = Yup.InferType<typeof trademarkApplicantDetailsSchema>;

export const trademarkDetailsSchema = Yup.object().shape({
    brand: Yup.string().required('Please enter the brand name'),
    language: Yup.string().required('Please select a language'),
    transliterationOfMark: Yup.string().when('language', {
        is: (language?: string) => Boolean(language) && language !== 'English',
        then: schema => schema.required('Please enter the transliteration of the mark'),
    }),
    translationOfMark: Yup.string().when('language', {
        is: (language?: string) => Boolean(language) && language !== 'English',
        then: schema => schema.required('Please enter the translation of the mark'),
    }),
    mainGoodsOrService: Yup.string().required('Please enter the main goods or service'),
    trademarkClass: Yup.string().required('Please select a class'),
    description: Yup.array().min(1, 'Please select at least one description'),
});

export type TrademarkDetailsValues = Yup.InferType<typeof trademarkDetailsSchema>;

// TAN Registration — single Application Details step. Business context is read-only from
// vendor; user selects the authorized person from saved people (People API).
export const tanApplicationSchema = Yup.object().shape({
    salutation: Yup.string().required('Please select a salutation'),
    authorizedPerson: Yup.string()
        .required('Please select the authorized person'),
    dscAvailable: Yup.string().required('Please select DSC availability'),
});

export const objectionApplicationDetailsSchema = Yup.object().shape({
    applicationNumber: Yup.string()
        .matches(/^\d+$/, 'Application number must contain numbers only')
        .test(notAllZeros.test, notAllZeros.message, notAllZeros.testFn)
        .required('Applicant Number is required'),
    brand: Yup.string().required(''),
    trademarkClass: Yup.string().required(''),
    applicationDate: Yup.string().required(''),
    applicantName: Yup.string().required(''),
    applicantAddress: Yup.string().required(''),
    // Unlike the fields above, Notice Date is genuinely user-picked (see
    // ObjectionApplicationDetailsStep's own comment — the vendor lookup has no notice-date
    // concept), so it gets a real, visible message instead of the blank one those use.
    noticeDate: Yup.string().required('Please select the notice date'),
    salutation: Yup.string().required('Please select a salutation'),
    authorizedPerson: Yup.string()
        .test(
            noLeadingOrTrailingWhitespace.test,
            'Authorized Person cannot start or end with a blank space',
            noLeadingOrTrailingWhitespace.testFn
        )
        .matches(nameOnlyRegex, 'Please enter a valid name')
        .required('Please select the authorized person'),
    objectionSections: Yup.array().min(1, 'Objection Section is required'),
    proofAvailable: Yup.array(),
});

// Import Export Code — Application Details (doc §9.2). Each detail list is only required while
// its own Preferred Sector chip is selected; a detail list for a deselected sector is hidden and
// cleared by the step component itself, so it's never actually present here to fail validation.
export const iecApplicationDetailsSchema = Yup.object().shape({
    businessApplicationId: Yup.string().required('Please select the business'),
    salutation: Yup.string().required('Please select a salutation'),
    entityType: Yup.string().required('Please select the entity type'),
    authorizedPersonId: Yup.string().required('Please select the authorized person'),
    preferredSectors: Yup.array().min(1, 'Select preferred sector'),
    importDetails: Yup.array().when('preferredSectors', {
        is: (sectors?: string[]) => Boolean(sectors?.includes('Import')),
        then: (schema) => schema.min(1, 'Select import details'),
    }),
    exportDetails: Yup.array().when('preferredSectors', {
        is: (sectors?: string[]) => Boolean(sectors?.includes('Export')),
        then: (schema) => schema.min(1, 'Select export details'),
    }),
    othersDetails: Yup.array().when('preferredSectors', {
        is: (sectors?: string[]) => Boolean(sectors?.includes('Others')),
        then: (schema) => schema.min(1, 'Enter others details'),
    }),
});

export const pfFormSchema = Yup.object().shape({
    totalEmployeeCount: Yup.string(),
    maleEmployeeCount: Yup.string().required('Male Employee Count is required'),
    femaleEmployeeCount: Yup.string().required('Female Employee Count is required'),
    primaryEmail: Yup.string().email('Please enter a valid email'),
    secondaryEmail: Yup.string().email('Please enter a valid email'),
    primaryMobile: Yup.string().matches(mobileRegex, { message: 'Please enter a valid 10-digit mobile number', excludeEmptyString: true }),
    secondaryMobile: Yup.string().matches(mobileRegex, { message: 'Please enter a valid 10-digit mobile number', excludeEmptyString: true }),
    natureOfBusiness: Yup.string().required('Please enter nature of business'),
    businessActivities: Yup.string(),
});


// GST Registration Cancellation — Step 1 (GST_Cancellation_Implementation_Plan.md §5.2). Only the
// 3 fields the source docx confirms; see types/index.ts's GstCancellationValues comment for why
// authorizedPerson isn't the richer GstAuthorizedPerson shape. selectedDirectorId (not
// authorizedPerson) is what the common VendorDirectorSelect picker actually binds to and validates
// — authorizedPerson is just its derived display name, always set alongside it.
export const gstCancellationDetailsSchema = Yup.object().shape({
    selectedVendorBusinessId: Yup.string().required('Please select the business to cancel'),
    salutation: Yup.string().required('Please select a salutation'),
    gstin: Yup.string()
        .matches(gstinRegex, 'Please enter a valid 15-character GSTIN')
        .required('Please enter the GSTIN'),
    selectedDirectorId: Yup.string().required('Please select the authorized person'),
    reasonForCancellation: Yup.string()
        .test(
            noLeadingOrTrailingWhitespace.test,
            'Reason for Cancellation cannot start or end with a blank space',
            noLeadingOrTrailingWhitespace.testFn
        )
        .matches(noLongRepeatedCharRegex, 'Please enter a valid reason')
        .min(10, 'Please describe the reason in at least 10 characters')
        .required('Please enter the reason for cancellation'),
});

// Same 15-char GSTIN pattern used across the app (Compliance/GSTForm, officeSupplies,
// GovernmentServices' own schema) — not re-deriving a new one for Amendment.
const amendmentGstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

// GST Amendment — one combined Amendment Details screen (GST_Amendment_Work_Flow.docx §A1/§B).
// natureOfBusinessActivity/hsnItems are only required when amendmentTypes includes 'Business
// Activity Change'; additionalPlaceOfAddress only when it includes 'APOB Address Change' (§A2/§E3),
// or unconditionally for GST Revocation (same page/catalog entry — see
// utils/gstAmendmentForm.ts's isGstAmendmentService) since Revocation always needs it regardless
// of amendmentTypes — selectedDirectorId (not authorizedPerson) is what the common
// VendorDirectorSelect picker binds to and validates, same split as Cancellation's own schema.
export const gstAmendmentDetailsSchema = (isRevocation: boolean) => Yup.object().shape({
    selectedVendorBusinessId: Yup.string().required('Please select the business to amend'),
    salutation: Yup.string().required('Please select a salutation'),
    selectedDirectorId: Yup.string().required('Please select the authorized person'),
    gstin: Yup.string()
        .matches(amendmentGstinRegex, 'Please enter a valid 15-character GSTIN')
        .required('Please enter the GSTIN'),
    // GST User Id / Password are explicitly optional (docx §B rows 4-5) — no validation beyond type.
    gstUserId: Yup.string(),
    gstPassword: Yup.string(),
    amendmentTypes: Yup.array().min(1, 'Please select at least one amendment type'),
    reasonForAmendment: Yup.string()
        .test(
            noLeadingOrTrailingWhitespace.test,
            'Reason for Amendment cannot start or end with a blank space',
            noLeadingOrTrailingWhitespace.testFn
        )
        .min(10, 'Please describe the reason in at least 10 characters')
        .required('Please enter the reason for amendment'),
    natureOfBusinessActivity: Yup.array().when('amendmentTypes', {
        is: (types?: string[]) => Boolean(types?.includes('Business Activity Change')),
        then: schema => schema.min(1, 'Please select at least one business activity'),
    }),
    hsnItems: Yup.array().when('amendmentTypes', {
        is: (types?: string[]) => Boolean(types?.includes('Business Activity Change')),
        then: schema => schema.min(1, 'Please select at least one HSN code'),
    }),
    additionalPlaceOfAddress: isRevocation
        ? Yup.string()
              .matches(containsLetterRegex, 'Please enter a valid address')
              .matches(noLongRepeatedCharRegex, 'Please enter a valid address')
              .required('Please enter the additional place of address')
        : Yup.string().when('amendmentTypes', {
              is: (types?: string[]) => Boolean(types?.includes('APOB Address Change')),
              then: schema =>
                  schema
                      .matches(containsLetterRegex, 'Please enter a valid address')
                      .matches(noLongRepeatedCharRegex, 'Please enter a valid address')
                      .required('Please enter the additional place of address'),
          }),
});

// Entity types where the CIN/LLPIN + Date of Incorporation section is HIDDEN and never validated
// (GST_Registration.pdf §E1). Kept in sync by hand with utils/gstForm.ts's requiresCinDoi — this
// file can't import from there (utils/gstForm.ts imports the schemas below, not the reverse).
const GST_ENTITY_TYPES_WITHOUT_CIN_DOI = ['proprietorship', 'individual', 'trust', 'partnership'];
const gstRequiresCinDoi = (entityType?: string) =>
    Boolean(entityType) &&
    !GST_ENTITY_TYPES_WITHOUT_CIN_DOI.includes(entityType!.trim().toLowerCase());

// GST Registration — Applicant Details (step 1). businessName/entityType are prefilled from the
// Business API and not retyped, but still validated as a safety net against a failed prefill.
export const gstApplicantDetailsSchema = Yup.object().shape({
    applicantType: Yup.string().required('Applicant Type is required'),
    premises: Yup.string().required('Nature of possession of premises is required'),
    businessName: Yup.string().required('Business Name is required'),
    salutation: Yup.string().required('Please select a salutation'),
    authorizedPersons: Yup.array()
        .min(1, 'Please add at least one authorized person')
        .of(gstAuthorizedPersonSchema),
    // Must name one of authorizedPersons' own keys — guards against a stale/dangling reference
    // left over from removing whichever person was previously marked primary.
    primaryAuthorizedPersonKey: Yup.string()
        .required('Please select the Authorized Person')
        .test(
            'is-a-real-person',
            'Please select the Authorized Person',
            (value, context) =>
                Array.isArray(context.parent.authorizedPersons) &&
                context.parent.authorizedPersons.some((p: { key: string }) => p.key === value)
        ),
    pan: Yup.string()
        .matches(panRegex, 'Please enter a valid PAN (e.g., ABCDE1234F)')
        .required('PAN Number is required'),
    mobileNumber: Yup.string()
        .matches(mobileRegex, 'Please enter a valid 10-digit mobile number starting with 6–9')
        .required('Mobile Number is required'),
    email: Yup.string().email('Please enter a valid email address').required('Email is required'),
    entityType: Yup.string().required('Please select the entity type'),
    cin: Yup.string().when('entityType', {
        is: gstRequiresCinDoi,
        then: schema => schema.required('Please enter the CIN/LLPIN'),
    }),
    doi: Yup.string().when('entityType', {
        is: gstRequiresCinDoi,
        then: schema => schema.required('Please enter the Date of Incorporation'),
    }),
});

export type GstApplicantDetailsValues = Yup.InferType<typeof gstApplicantDetailsSchema>;

// Maharashtra-only Electricity Board / CA Number fields (GST_Registration.pdf §E4). Kept in sync
// by hand with utils/gstForm.ts's isMaharashtra, same reason as gstRequiresCinDoi above.
const isGstMaharashtra = (state?: string) => (state ?? '').trim().toLowerCase() === 'maharashtra';

// GST Registration — Address Details (step 2). Circle/Commissionerate/Division/Range are
// populated from the jurisdiction lookup, not typed — required() still guards Next until a
// lookup has actually resolved them, same reasoning as Objection's fetched-not-typed fields above.
export const gstAddressDetailsSchema = Yup.object().shape({
    gstApplyingState: Yup.string().required('Please select the GST applying state'),
    district: Yup.string().required('District is required'),
    pincode: Yup.string()
        .matches(/^\d{6}$/, 'Please enter a valid 6-digit pincode')
        .required('Pincode is required'),
    circleId: Yup.string().required('Please select the Circle'),
    commissionerateId: Yup.string().required('Please select the Commissionerate'),
    divisionId: Yup.string().required('Please select the Division'),
    rangeId: Yup.string().required('Please select the Range'),
    address: Yup.string().required('Address is required'),
    electricityBoard: Yup.string().when('gstApplyingState', {
        is: isGstMaharashtra,
        then: schema => schema.required('Please select the Electricity Board'),
    }),
    caNumber: Yup.string().when('gstApplyingState', {
        is: isGstMaharashtra,
        then: schema => schema.required('Please enter the CA Number'),
    }),
});

export type GstAddressDetailsValues = Yup.InferType<typeof gstAddressDetailsSchema>;

// GST Registration — GST Information (step 3). hsnItems/sacItems are validated together (at least
// one code overall) rather than each requiring its own minimum — SAC search isn't confirmed by
// IndiaFilings yet (GST_REGISTRATION_PDF_SPEC.md §E5), so sacItems is always empty for now; once
// it's built, this still validates correctly without changes.
export const gstInformationSchema = Yup.object().shape({
    natureOfBusinessActivity: Yup.array().min(1, 'Please select at least one business activity'),
    othersActivity: Yup.string().when('natureOfBusinessActivity', {
        is: (activities?: string[]) => Array.isArray(activities) && activities.includes('Others'),
        then: schema => schema.required('Please specify the other business activity'),
    }),
    registrationUnderRule14A: Yup.string().required('Please select Yes or No'),
    hsnItems: Yup.array().test(
        'at-least-one-hsn-or-sac',
        'Please select at least one HSN or SAC code',
        function hasAtLeastOne(hsnItems) {
            const sacItems = this.parent.sacItems as unknown[] | undefined;
            return Boolean(hsnItems?.length) || Boolean(sacItems?.length);
        }
    ),
});

export type GstInformationValues = Yup.InferType<typeof gstInformationSchema>;

// GST Registration — Documents (step 4). The vendor's service-79 document checklist (see
// GstDocumentKey in utils/gstForm.ts) has no per-doc "mandatory" flag, and realistically a
// business only has ONE applicable address-proof document (Electricity Bill *or* Lease Agreement
// *or* ...) — so this requires at least one successful upload overall, not every listed type.
export const gstDocumentsSchema = Yup.object().shape({
    documents: Yup.object().test(
        'at-least-one-document',
        'Please upload at least one document',
        value =>
            Boolean(value) &&
            Object.values(
                value as Record<string, { docUrl?: string | null } | null | undefined>
            ).some(doc => Boolean(doc?.docUrl))
    ),
});

export type GstDocumentsValues = Yup.InferType<typeof gstDocumentsSchema>;

// GST Registration — Review & Submit (step 5, read-only summary + confirmation checkbox before
// filing), same gating pattern as Business Registration's RegistrationFiling.tsx.
export const gstReviewSchema = Yup.object().shape({
    filingConfirmed: Yup.boolean().oneOf([true], 'Please confirm the details before submitting'),
});

export const panApplicantDetailsSchema = Yup.object().shape({
    salutation: Yup.string().required('Please select a salutation'),
    authorizedPersonId: Yup.string().required('Please select the authorized person'),
    dscAvailable: Yup.string().required('Please select DSC availability'),
});

export type GstReviewValues = Yup.InferType<typeof gstReviewSchema>;

export const esiFormSchema = Yup.object().shape({
    totalEmployeeCount: Yup.string().required('Total Employee Count is required'),
    maleEmployeeCount: Yup.string()
        .required('Male Employee Count is required')
        .test('not-zero', 'Male Employee Count must be greater than 0', (value) => Number(value) > 0),
    femaleEmployeeCount: Yup.string()
        .required('Female Employee Count is required')
        .test('not-zero', 'Female Employee Count must be greater than 0', (value) => Number(value) > 0),
    primaryEmail: Yup.string().email('Please enter a valid email'),
    secondaryEmail: Yup.string().email('Please enter a valid email'),
    primaryMobile: Yup.string().matches(mobileRegex, { message: 'Please enter a valid 10-digit mobile number', excludeEmptyString: true }),
    secondaryMobile: Yup.string().matches(mobileRegex, { message: 'Please enter a valid 10-digit mobile number', excludeEmptyString: true }),
    natureOfBusiness: Yup.string().required('Please enter nature of business'),
    businessActivities: Yup.string(),
});


export const expeditedApplicationDetailsSchema = Yup.object().shape({
    applicationNumber: Yup.string()
        .matches(/^\d+$/, 'Only numbers are allowed')
        .test(notAllZeros.test, notAllZeros.message, notAllZeros.testFn)
        .required('Application number is required'),
    brand: Yup.string().required(''),
    trademarkClass: Yup.string().required(''),
    applicationDate: Yup.string().required('Application date is required'),
    applicantName: Yup.string().required('Please select a business name to proceed'),
    entityType: Yup.string().required(''),
    salutation: Yup.string().required('Please select a salutation'),
    // Always required — Individual/Proprietorship arrive already auto-filled (see
    // ExpeditedApplicationDetailsStep), everyone else must pick one.
    authorizedPerson: Yup.string()
        .test(
            noLeadingOrTrailingWhitespace.test,
            'Authorized Person cannot start or end with a blank space',
            noLeadingOrTrailingWhitespace.testFn
        )
        .matches(nameOnlyRegex, 'Please enter a valid name')
        .required('Please enter the authorized person'),
    applicantAddress: Yup.string()
        .matches(containsLetterRegex, 'Please enter a valid address')
        .matches(noLongRepeatedCharRegex, 'Please enter a valid address')
        .required('Applicant address is required'),
    // Free-form prose, not a name/address — numbers and punctuation are legitimate here (e.g. "under
    // Rule 34"), so only the whitespace/garbage/length checks apply, not the letters-only regex.
    declarationReason: Yup.string()
        .test(
            noLeadingOrTrailingWhitespace.test,
            'Declaration of reason cannot start or end with a blank space',
            noLeadingOrTrailingWhitespace.testFn
        )
        .matches(noLongRepeatedCharRegex, 'Please enter a valid reason')
        .min(10, 'Please provide at least 10 characters')
        .required('Declaration of reason is required'),
});

const panRegexFssai = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

// Tatkal filing only collects PAN — Aadhaar isn't asked for (not sent to the vendor either, see
// purchase's buildFssaiSmartFormBody), so it's left unvalidated here.
export const fssaiBusinessInfoSchema = Yup.object().shape({
    businessApplicationId: Yup.string().required('Please select the business'),
    salutation: Yup.string().required('Please select a salutation'),
    entityType: Yup.string().required('Please select the entity type'),
    authorizedPersonId: Yup.string().required('Please select the authorized person'),
    kindOfBusinessIds: Yup.array().min(1, 'Please select at least one category'),
    foodProductIds: Yup.array().min(1, 'Please select at least one product'),
    filingMethod: Yup.string().required('Please select a filing method'),
    numberOfYears: Yup.string().required('Please select the number of years'),
    pan: Yup.string().when('filingMethod', {
        is: 'Tatkal',
        then: (schema) => schema.matches(panRegexFssai, 'Invalid PAN format.').required('Please enter the PAN'),
    }),
});


export const fssaiAddressInfoSchema = Yup.object().shape({
    address: Yup.string()
        .matches(containsLetterRegex, 'Please enter a valid address')
        .matches(noLongRepeatedCharRegex, 'Please enter a valid address')
        .required('Please enter the address'),
    stateId: Yup.string().required('Please select the state'),
    pincode: Yup.string()
        .matches(/^\d{6}$/, 'Please enter a valid 6-digit pincode')
        .required('Please enter the pincode'),
    districtId: Yup.string().required('Please select the district'),
    subDivisionId: Yup.string().required('Please select the sub division'),
    villageId: Yup.string().required('Please select the village'),
});

const gstinRegexFssaiLicense = /^[A-Z0-9]{1,15}$/;
const cinLlpinRegexFssaiLicense = /^[A-Z0-9-]{1,21}$/;

export const fssaiLicenseBusinessInfoSchema = Yup.object().shape({
  
    salutation: Yup.string().required('Please select a salutation'),
    authorizedPersonId: Yup.string().required('Please select the authorized person'),
    kindOfBusinessIds: Yup.array().min(1, 'Please select at least one category'),
    foodProductIds: Yup.array().min(1, 'Please select at least one product'),
    filingMethod: Yup.string().required('Please select a filing method'),
    numberOfYears: Yup.string().required('Please select the number of years'),
    gstin: Yup.string().when('filingMethod', {
        is: 'Tatkal',
        then: (schema) => schema.matches(gstinRegexFssaiLicense, 'Invalid GSTIN format.').required('Please enter the GSTIN'),
    }),
    cinLlpin: Yup.string().when('filingMethod', {
        is: 'Tatkal',
        then: (schema) => schema.matches(cinLlpinRegexFssaiLicense, 'Invalid CIN/LLPIN format.').required('Please enter the CIN/LLPIN'),
    }),
});

// UDYAM Registration (doc §10). One schema per wizard step, matched to currentStep.
// Whitespace-only counts as empty (doc §10.2), so it gets the field's own required message.
const requiredText = (message: string) =>
    Yup.string()
        .test('not-only-spaces', message, (value) => Boolean((value ?? '').trim()))
        .required(message);

// Each figure is validated on its own — the doc is explicit that WDV + Exclusion Cost need not
// equal Total Turnover, and that the form derives no Micro/Small/Medium class from them.
const requiredFigure = (message: string) =>
    Yup.string()
        .matches(/^\d+(\.\d{1,2})?$/, 'Please enter a valid amount')
        .required(message);

const requiredCount = (message: string) =>
    Yup.string()
        .matches(/^\d+$/, 'Please enter a valid number')
        .required(message);

// PAN 4th character by organisation type (IndiaFilings, 2026-11-11): P for Proprietary, H for the
// HUF's own PAN, and neither for every other type.
const PAN_TYPE_BY_ORGANISATION: Record<string, { char: string; message: string }> = {
    Proprietary: { char: 'P', message: 'Please enter a personal PAN for this organisation type' },
    'Hindu Undivided Family': { char: 'H', message: "Please enter the HUF's own PAN" },
};

const udyamPanSchema = Yup.string()
    .matches(panRegex, 'Please enter a valid PAN (e.g., ABCDE1234F)')
    .required('Please enter the PAN')
    .when('organisationType', ([organisationType], schema) => {
        if (!organisationType) return schema;
        const rule = PAN_TYPE_BY_ORGANISATION[organisationType];
        return schema.test(
            'pan-type',
            rule?.message ?? 'Please enter the business PAN, not a personal PAN',
            (value) => {
                if (!value) return true;
                const fourth = value.charAt(3).toUpperCase();
                return rule ? fourth === rule.char : fourth !== 'P' && fourth !== 'H';
            }
        );
    });

// Payment Links' business-name rule plus ( ) and , — prefilled from the profile's legal name, which
// can carry "(OPC)" or "India, Ltd".
const udyamCompanyName = requiredText('Please enter the company name')
    .min(3, 'Company name must be at least 3 characters')
    .max(200, 'Maximum 200 characters are allowed')
    .test(noLeadingOrTrailingWhitespace.test, 'Company name cannot start or end with a blank space', noLeadingOrTrailingWhitespace.testFn)
    .test('no-consecutive-whitespace', 'Company name cannot contain consecutive whitespaces', (value) => !value || !/\s{2,}/.test(value))
    .test('has-letters', 'Please enter a valid company name', (value) => !value || /[A-Za-z]/.test(value))
    .matches(noLongRepeatedCharRegex, 'Please enter a valid company name')
    .matches(/^[A-Za-z0-9&.,()'-]+(?: [A-Za-z0-9&.,()'-]+)*$/, "Company name can only contain letters, numbers, & . , ( ) - ' and single spaces");

// UAM is fixed (e.g. DL05A0000001). EM-II numbers vary by state ("330021100567", "33-002-11-00567"),
// so only the character set and a digit are enforced.
const previousRegistrationNumber = Yup.string().when('previousRegistration', ([type]) => {
    if (!type || type === 'N/A') return Yup.string();
    const schema = requiredText('Please enter the previous EM / UAM number');
    return type === 'Previous UAM'
        ? schema.matches(/^[A-Z]{2}\d{2}[A-Z]\d{7}$/i, 'Please enter a valid UAM number (e.g., DL05A0000001)')
        : schema
              .matches(/^[A-Z0-9/-]{6,30}$/i, 'Please enter a valid EM-II number')
              .test('has-digits', 'Please enter a valid EM-II number', (value) => !value || /\d/.test(value));
});

export const udyamFormOneSchema = Yup.object().shape({
    companyName: udyamCompanyName,
    salutation: Yup.string().required('Please select a salutation'),
    authorisedPersonId: Yup.string().required('Please select the authorized person'),
    nameAsPerAadhaar: Yup.string()
        .matches(nameOnlyRegex, 'Name must contain only alphabets and spaces')
        .required('Please enter the name as per the Aadhaar card'),
    businessActivity: requiredText('Please enter the business activity'),
    wdv: requiredFigure('Please enter the written down value'),
    exclusionCost: requiredFigure('Please enter the exclusion cost'),
    totalTurnover: requiredFigure('Please enter the total turnover'),
    organisationType: Yup.string().required('Please select the organisation type'),
    mobile: Yup.string()
        .matches(mobileRegex, 'Please enter a valid 10-digit mobile number starting with 6–9')
        .required('Please enter the mobile number'),
    email: Yup.string().email('Please enter a valid email address').required('Please enter the email'),
    gender: Yup.string().required('Please select a gender'),
    divyang: Yup.string().required('Please select an option'),
    pan: udyamPanSchema,
    incorporationDate: Yup.string().required('Please select the incorporation date'),
    socialCategory: Yup.string().required('Please select the social category'),
    gstin: Yup.string().required('Please select an option'),
    previousRegistration: Yup.string().required('Please select an option'),
    previousRegistrationNumber,
});

// Same rules as Payment Links' bank step, plus a letter check so a pasted number can't pass as a name.
const bankTextName = (label: string, pattern: RegExp) =>
    requiredText(`Please enter the ${label.toLowerCase()}`)
        .min(3, `${label} must be at least 3 characters`)
        .max(100, 'Maximum 100 characters are allowed')
        .test(noLeadingOrTrailingWhitespace.test, `${label} cannot start or end with whitespace`, noLeadingOrTrailingWhitespace.testFn)
        .test('no-consecutive-whitespace', `${label} cannot contain consecutive whitespaces`, (value) => !value || !/\s{2,}/.test(value))
        .test('has-letters', `Please enter a valid ${label.toLowerCase()}`, (value) => !value || /[A-Za-z]/.test(value))
        .matches(pattern, `Please enter a valid ${label.toLowerCase()}`);

// Bank lines are preview-only per doc §6.4, but View Business supplies none (only a
// `bank_account` count), so the form asks for them. `requireBank` goes false the moment the
// vendor does return them for a business.
export const buildUdyamFormOneSchema = (requireBank: boolean) =>
    udyamFormOneSchema.shape(
        requireBank
            ? {
                  bank: Yup.object().shape({
                      accountName: bankTextName('Account holder name', /^[A-Za-z0-9.&/-]+(?: [A-Za-z0-9.&/-]+)*$/),
                      accountType: Yup.string().required('Please select the account type'),
                      bankName: bankTextName('Bank name', /^[A-Za-z.&()'-]+(?: [A-Za-z.&()'-]+)*$/),
                      bankAccountNumber: Yup.string()
                          .matches(/^\d{9,18}$/, 'Please enter a valid account number')
                          .required('Please enter the bank account number'),
                      ifscCode: Yup.string()
                          .matches(/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/, 'Please enter a valid IFSC code')
                          .required('Please enter the IFSC code'),
                  }),
              }
            : {}
    );

// Address rules follow the company profile address (profile/schema): trimmed, single-spaced, ≤ 50.
const addressText = (label: string) =>
    requiredText(`Please enter the ${label.toLowerCase()}`)
        .max(50, 'Maximum 50 characters are allowed')
        .test(noLeadingOrTrailingWhitespace.test, `${label} cannot start or end with a blank space`, noLeadingOrTrailingWhitespace.testFn)
        .test('no-consecutive-whitespace', `${label} cannot contain consecutive whitespaces`, (value) => !value || !/\s{2,}/.test(value))
        .matches(noLongRepeatedCharRegex, `Please enter a valid ${label.toLowerCase()}`);

// Profile's address-line rule; `.` and `/` added for "M.G. Road" / "12/3 Cross".
const addressLine = (label: string) =>
    addressText(label)
        .min(3, `${label} must be at least 3 characters`)
        .test('not-only-numbers', `${label} cannot contain only numbers`, (value) => !value || /[^\d\s]/.test(value))
        .matches(/^[a-zA-Z0-9\s,./-]+$/, `Please enter a valid ${label.toLowerCase()}`);

// Profile's city rule.
const placeName = (label: string) =>
    addressText(label)
        .min(3, `${label} must be at least 3 characters`)
        .matches(nameOnlyRegex, `Please enter a valid ${label.toLowerCase()}`);

// Door numbers are often just digits or short ("12", "4/2"), so no length floor or letter check.
const flatDoorNo = addressText('Flat / door number')
    .matches(/^[a-zA-Z0-9\s,/-]+$/, 'Please enter a valid flat / door number')
    .test('has-alphanumeric', 'Please enter a valid flat / door number', (value) => !value || /[a-zA-Z0-9]/.test(value));

const udyamAddressSchema = Yup.object().shape({
    flatDoorNo,
    buildingName: addressLine('Building name'),
    villageTown: placeName('Village / town'),
    roadStreet: addressLine('Road / street'),
    city: placeName('City'),
    state: Yup.string().required('Please select the state'),
    district: Yup.string().required('Please select the district'),
    pinCode: Yup.string()
        .matches(indianPincodeRegex, 'Please enter a valid 6-digit PIN code')
        .required('Please enter the PIN code'),
});

// Unit Name is always required; the unit address block only while Plant / Unit Location Same as
// Business Address is unchecked (.when follows the live checkbox). Block is business-address only.
export const udyamFormTwoSchema = Yup.object().shape({
    businessAddress: udyamAddressSchema.shape({ block: addressLine('Block') }),
    unitName: requiredText('Please enter the unit name'),
    unitAddress: Yup.object().when('plantSameAsBusinessAddress', {
        is: false,
        then: () => udyamAddressSchema,
    }),
});

export const udyamFormThreeSchema = Yup.object().shape({
    commencedOperations: Yup.string().required('Please select an option'),
    commencementDate: Yup.string().when('commencedOperations', {
        is: 'Yes',
        then: (schema) => schema.required('Please select the commencement date'),
    }),
    majorActivity: Yup.string().required('Please select the major activity'),
    // Each row needs the full chain (vendor rule); the same 5-digit code can't be added twice.
    nicCodes: Yup.array()
        .of(
            Yup.object().shape({
                activity: Yup.string().required('Please select the NIC activity'),
                nic2: Yup.string().required('Please select the NIC 2-digit code'),
                nic4: Yup.string().required('Please select the NIC 4-digit code'),
                nic5: Yup.string().required('Please select the NIC 5-digit code'),
            })
        )
        .min(1, 'Please add at least one NIC code')
        .test('unique-nic', function uniqueNicCodes(rows) {
            const seen = new Set<string>();
            for (let i = 0; i < (rows ?? []).length; i += 1) {
                const key = rows?.[i]?.nic5 ? `${rows[i].activity}|${rows[i].nic5}` : '';
                if (key && seen.has(key)) {
                    return this.createError({ path: `${this.path}[${i}].nic5`, message: 'This NIC code is already added' });
                }
                if (key) seen.add(key);
            }
            return true;
        }),
    maleEmployees: requiredCount('Please enter the number of male employees'),
    femaleEmployees: requiredCount('Please enter the number of female employees'),
    otherEmployees: requiredCount('Please enter the number of other employees'),
});

// Professional Tax Registration — Main step (Professional-Tax-Registration.pdf §6's six required
// answers). The Chennai-only extras (§6.1) are required only while the loaded business district is
// Chennai — isChennai is passed in by the caller (PtMainStep doesn't own the loaded district, the
// business profile in usePtApplicationData.ts does), same `.when` pattern as gstAddressDetailsSchema's
// Maharashtra-only fields.
export const ptMainStepSchema = (isChennai: boolean) =>
    Yup.object().shape({
        certificateType: Yup.string().required('Please select the Professional Tax Certificate Type'),
        salutation: Yup.string().required('Please select a salutation'),
        selectedDirectorId: Yup.string().required('Please select the authorized person'),
        natureOfBusinessActivity: Yup.array().min(1, 'Please select at least one business activity'),
        femaleEmployeesCount: Yup.string().required('Please enter the female employees count'),
        maleEmployeesCount: Yup.string().required('Please enter the male employees count'),
        propertyTaxNumberAvailable: isChennai
            ? Yup.string().required('Please select Yes or No')
            : Yup.string(),
        propertyTaxNumber: isChennai
            ? Yup.string().when('propertyTaxNumberAvailable', {
                  is: 'yes',
                  then: schema => schema.required('Please enter the property tax number'),
              })
            : Yup.string(),
        doorNo: isChennai
            ? Yup.string().when('propertyTaxNumberAvailable', {
                  is: 'no',
                  then: schema => schema.required('Please enter the door number'),
              })
            : Yup.string(),
        area: isChennai
            ? Yup.string().when('propertyTaxNumberAvailable', {
                  is: 'no',
                  then: schema => schema.required('Please enter the area'),
              })
            : Yup.string(),
        chennaiPincode: isChennai
            ? Yup.string().when('propertyTaxNumberAvailable', {
                  is: 'no',
                  then: schema =>
                      schema
                          .matches(/^\d{6}$/, 'Please enter a valid 6-digit pincode')
                          .required('Please enter the pincode'),
              })
            : Yup.string(),
        categoryType: isChennai
            ? Yup.string().required('Please select the category type')
            : Yup.string(),
        dateOfCommencement: isChennai
            ? Yup.string().required('Please select the date of commencement')
            : Yup.string(),
        halfYearlyGrossIncome: isChennai
            ? Yup.string().required('Please enter the half-yearly gross income')
            : Yup.string(),
    });

// Professional Tax Registration — Review & Submit, same gating pattern as gstReviewSchema.
export const ptReviewSchema = Yup.object().shape({
    filingConfirmed: Yup.boolean().oneOf([true], 'Please confirm the details before submitting'),
});
