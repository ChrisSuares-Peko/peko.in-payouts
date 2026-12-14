export interface Application {
    id: number;
    serviceId: number;
    name: string;
    applicationId: string;
    status: 'Approved' | 'Under Review' | 'Action Required';
    progress: number;
    appliedOn: string;
    updatedOn: string;
    expectedCompletion: string;
}

export type ServiceTab = 'Mandatory' | 'Regulatory Dependent' | 'Good-to-have';
export type ServiceAuthority = 'All' | 'Central' | 'State';
export type ServiceCategory =
    | 'All'
    | 'Tax & Compliance'
    | 'Licenses & Permits'
    | 'Certifications'
    | 'Trade Enablement'
    | 'Pharma & Drugs'
    | 'Pesticides'
    | 'Fertilizers'
    | 'Hospital & Healthcare'
    | 'Hotels & Hospitality'
    | 'Data Security'
    | 'Financial Services'
    | 'Telecom & IT'
    | 'Education'
    | 'Transport & Logistics'
    | 'Business Recognition'
    | 'Intellectual Property';

export interface Service {
    id: number;
    // Vendor's numeric service_id (distinct from id/accessKey, the vendorCatalogId) — null if not sourced from the vendor catalog.
    serviceId: number | null;
    name: string;
    slug: string;
    accessKey: string;
    description: string;
    category: string;
    tab: ServiceTab;
    duration: string;
    price: number;
    govtFee: number | 'Free';
}

export type FieldType =
    | 'text'
    | 'select'
    | 'textarea'
    | 'date'
    | 'time'
    | 'checkbox'
    | 'multi-text'
    | 'radio';
export type StepType = 'form' | 'upload' | 'review' | 'payment';

export interface FormField {
    name: string;
    label: string;
    type: FieldType;
    placeholder?: string;
    helperText?: string;
    required?: boolean;
    multiple?: boolean;
    options?: string[];
    rows?: number;
    maxToday?: boolean;
    minToday?: boolean;
    maxDaysFromToday?: number;
    showTime?: boolean;
    dependsOn?: { field: string; values: string[] };
    maxLength?: number;
    minLength?: number;
    convertToUppercase?: boolean;
    allowNumbersOnly?: boolean;
    minValue?: number;
    maxValue?: number;
    allowAlphabetsAndSpaceOnly?: boolean;
    readOnly?: boolean;
    defaultValue?: string;
    dynamicOptions?: { dependsOnField: string; queryParam: string; endpoint: string };
    staticEndpoint?: string;
    conditionalText?: { dependsOnField: string; triggerValue: string; textPlaceholder?: string };
    dependentOptions?: { dependsOnField: string; optionsMap: Record<string, string[]> };
}

export interface FormStep {
    title: string;
    stepType: StepType;
    infoBanner?: string;
    fields: FormField[];
}

export interface TimelineStep {
    title: string;
    description: string;
}

export interface ServiceDetail {
    serviceId: number;
    subtitle: string;
    governmentFee: 'Free' | number;
    timeline: TimelineStep[];
    deliverables: string[];
    documents: string[];
}

// Trademark Registration form values (Steps 1-3) — kept here, not in the page component, to avoid an import/no-cycle violation.
export interface ApplicantDetailsValues {
    trademarkOwner: string;
    entityType: string;
    salutation: string;
    authorizedPerson: string;
    address: string;
    pincode: string;
    state: string;
    district: string;
    country: string;
    // Not shown in the UI — required by the vendor Smart Form separately from address; sourced the same way as the other address fields.
    city: string;
    // Step 2 — Main Goods/Service search, Class, and Description.
    mainGoodsOrService: string;
    trademarkClass: string;
    description: string[];
    brand: string;
    language: string;
    // Only shown/required when Language isn't English.
    transliterationOfMark: string;
    translationOfMark: string;
    trademarkInUse: boolean;
    // Only shown when trademarkInUse is checked — optional even then. Stored/sent as
    // YYYY-MM-DD (see used_since in the Smart Form payload); usedSinceDisplay is the
    // DD-MM-YYYY mirror the shared DatePickerInput actually binds to, kept in sync via
    // its handleChange — UI-only, never read at submission time.
    usedSince: string;
    usedSinceDisplay: string;
    associatedMarks: string;
    // Step 3 (Logo Upload) — optional; word on the logo must match Step 2's Brand.
    logo: string | null;
    logoFormat: string | undefined;
}

// TAN Registration form values — single Application Details screen.
// Business context (name, entity type, address) is read-only from vendor.
// Authorized person is selected from saved people (populated via the People API).
export interface TanFormValues {
    salutation: string;
    authorizedPerson: string; // Full name of the selected authorized person
    dscAvailable: string; // 'Yes' | 'No'
}

// Trademark Objection form values — single Application Details screen (the application number
// drives every fetched field below it) + Documents + Preview. Kept here alongside
// ApplicantDetailsValues for the same import/no-cycle reason.
export interface ObjectionApplicantDetailsValues {
    applicationNumber: string;
    // Brand/class/dates/applicant name+address are fetched FROM applicationNumber — never typed
    // manually (see ObjectionApplicationDetailsStep's lookup gating). Empty until a lookup resolves.
    brand: string;
    trademarkClass: string;
    applicationDate: string;
    noticeDate: string;
    applicantName: string;
    applicantAddress: string;
    // User-selected.
    salutation: string;
    authorizedPerson: string;
    // Multi-select — the applicant can raise more than one ground against the same notice.
    objectionSections: string[];
    // Multi-select, optional — vendor validator has no requirement on this field.
    proofAvailable: string[];
}
export interface PfUploadedDocument {
    docUrl: string | null;
    fileName: string;
}
export interface PfApplicantDetailsValues {
    maleEmployeeCount: string;
    femaleEmployeeCount: string;
    totalEmployeeCount: string;
    primaryEmail: string;
    secondaryEmail: string;
    primaryMobile: string;
    secondaryMobile: string;
    natureOfBusiness: string;
    businessActivities: string;
    // Keyed by the vendor's document_Nid (see VendorServiceDocument in apis/index.ts) — which
    // documents are mandatory for a given entity type is decided client-side, see
    // getPfRequiredDocuments in utils/pfForm.ts.
    documents: Record<string, PfUploadedDocument | null>;
}

// One added-person record on Step 1's Authorized Persons list. Sent to the vendor as
// partner_details[] at filing time (GST_REGISTRATION_PDF_SPEC.md §E7a #30). Which one becomes the
// payload's singular authorized_person/authorized_person_id is decided by
// GstApplicationValues.primaryAuthorizedPersonKey (a flat field, not a per-item boolean, so the
// "pick one" UI is a single RadioGroupInput rather than needing manual cross-item exclusivity
// logic) — people_id itself is assigned server-side at submit (see submitGstFilingV2), not stored
// on the FE value at all, since people are only created with the vendor once, at final submit.
export interface GstAuthorizedPerson {
    key: string;
    salutation: string;
    fullName: string;
    pan: string;
    dob: string;
    mobile: string;
    email: string;
    relationship: string;
}

// GST Registration Smart Form values (Steps 1-3, GST_Registration.pdf §E) — kept here for the
// same import/no-cycle reason as ApplicantDetailsValues above. One flat interface across all
// steps, used as the single <Formik<GstApplicationValues>> generic in GstRegistrationForm.tsx.
export interface GstApplicationValues {
    // Step 1 — Applicant Details
    applicantType: string;
    premises: string;
    businessName: string;
    salutation: string;
    authorizedPersons: GstAuthorizedPerson[];
    // The key of whichever authorizedPersons entry is the primary Authorized Person (§E7a #6).
    primaryAuthorizedPersonKey: string;
    pan: string;
    mobileNumber: string;
    email: string;
    // Entity type is not itself a Smart Form field — it's what decides whether cin/doi are shown
    // (§E1), resolved the same way Trademark's ApplicantDetailsStep resolves entityType.
    entityType: string;
    // Shown/required only when entityType requires it (§E1) — see requiresCinDoi in utils/gstForm.ts.
    cin: string;
    doi: string;
    // Step 2 — Address Details
    gstApplyingState: string;
    district: string;
    // Not shown/edited by the user — populated alongside district from the same pincode lookup,
    // carried through only for the filing payload's city/place fields (§E7a #18/#19).
    city: string;
    place: string;
    pincode: string;
    circle: string;
    circleId: string;
    commissionerate: string;
    commissionerateId: string;
    division: string;
    divisionId: string;
    range: string;
    rangeId: string;
    address: string;
    // Shown/required only when gstApplyingState === 'Maharashtra' (§E4).
    electricityBoard: string;
    caNumber: string;
    // Step 3 — GST Information
    natureOfBusinessActivity: string[];
    // Shown/required only when natureOfBusinessActivity includes 'Others' (§E4).
    othersActivity: string;
    registrationUnderRule14A: string;
    // Split per §E5 — hsnItems/sacItems each capped at 5, submitted separately as
    // top5_goods_and_services (combined) at filing time.
    hsnItems: { code: string; description: string }[];
    sacItems: { code: string; description: string }[];
    // Step 4 — Documents. NOT personal KYC docs (no PAN/photo per Authorized Person) — GST
    // Registration's own vendor document checklist (service 79, confirmed live 2026-09-29 via
    // GET /v4/docs/Service) is business/address-proof documents instead (see GstDocumentKey in
    // utils/gstForm.ts for the full list and why). Uploaded straight to the vendor as "Service
    // Document"s via the already-shipped uploadGstDocumentV2/uploadGstDocumentApi — business-level,
    // not tied to any one Authorized Person, so this is a flat object, not a per-array-item field.
    documents: GstDocuments;
    // Step 5 — Review & Submit. Gates the final Submit button, same pattern as Business
    // Registration's RegistrationFiling.tsx filingConfirmed checkbox.
    filingConfirmed: boolean;
}

// GST Registration Cancellation values (service_id 126, confirmed via the synced vendor catalog —
// see GST_Cancellation_Implementation_Plan.md). Deliberately only the 3 fields the source docx
// (GST_Registration_Cancellation_Work_Flow.docx §A1/§B) actually shows — salutation, Authorized
// Person and Reason for Cancellation — plus the pre-payment business selection. Authorized Person
// uses the common vendor-director picker (VendorDirectorSelect/AddVendorDirectorModal/
// useVendorDirectors, shared with the rest of GovernmentServicesV2): selectedDirectorId is the
// picker's own bound value (a director's people_id/id), authorizedPerson is the derived display
// name (directorDisplayName) kept in sync whenever selectedDirectorId changes — every other
// consumer (Preview, the declaration text, the backend payload) reads authorizedPerson, not the id.
export interface GstCancellationValues {
    selectedVendorBusinessId: string;
    salutation: string;
    // User-entered — View Business's own gstin often comes back empty on the vendor sandbox, so it's
    // typed here rather than only ever prefilled from vendorBusiness.gstin.
    gstin: string;
    selectedDirectorId: string;
    authorizedPerson: string;
    reasonForCancellation: string;
    currentStep: number;
}

export interface GstUploadedDocument {
    docUrl: string | null;
    fileName: string;
}

// Keyed by GstDocumentKey (utils/gstForm.ts's GST_DOCUMENT_TYPES) — kept as a plain Partial record
// here (not importing GstDocumentKey) to avoid a utils -> types import cycle, same reasoning as
// this file's other GST interfaces.
export type GstDocuments = Partial<
    Record<
        | 'electricityBill'
        | 'telephoneBill'
        | 'propertyTaxReceipt'
        | 'leaseRentAgreement'
        | 'partnershipDeed'
        | 'incorporationCertificate'
        | 'legalOwnershipDocument',
        GstUploadedDocument | null
    >
>;

export interface EsiUploadedDocument {
    docUrl: string | null;
    fileName: string;
}

export interface EsiApplicantDetailsValues {
    totalEmployeeCount: string;
    maleEmployeeCount: string;
    femaleEmployeeCount: string;
    primaryEmail: string;
    secondaryEmail: string;
    primaryMobile: string;
    secondaryMobile: string;
    natureOfBusiness: string;
    businessActivities: string;
    // Keyed by the vendor's document_Nid (see VendorServiceDocument in apis/index.ts) — which
    // documents are mandatory for a given entity type is decided client-side, see
    // getEsiRequiredDocuments in utils/esiForm.ts.
    documents: Record<string, EsiUploadedDocument | null>;
}

// GST Amendment form values (GST_Amendment_Work_Flow.docx) — one combined screen (the docx's own
// "steps" are conceptual groupings, not separate wizard pages — the screenshot shows every field on
// one scrollable form, same as Cancellation's own single Details step) + a Review step. Authorized
// Person uses the same common vendor-director picker as Cancellation (selectedDirectorId bound to
// VendorDirectorSelect, authorizedPerson the derived display name). natureOfBusinessActivity/
// hsnItems only apply when amendmentTypes includes 'Business Activity Change';
// additionalPlaceOfAddress only when it includes 'APOB Address Change' (docx §A2/§E3).
export interface GstAmendmentValues {
    selectedVendorBusinessId: string;
    salutation: string;
    selectedDirectorId: string;
    authorizedPerson: string;
    gstin: string;
    // Optional GST portal credentials (docx §B rows 4-5) — not required, vendor use unconfirmed.
    gstUserId: string;
    gstPassword: string;
    amendmentTypes: string[];
    reasonForAmendment: string;
    natureOfBusinessActivity: string[];
    hsnItems: { code: string; description: string }[];
    additionalPlaceOfAddress: string;
    currentStep: number;
}

export interface PanUploadedDocument {
    docUrl: string | null;
    fileName: string;
}

export interface PanApplicantDetailsValues {
    salutation: string;
    authorizedPersonId: string;
    authorizedPerson: string;
    dscAvailable: 'Yes' | 'No' | '';
    documents: Record<string, PanUploadedDocument | null>;
}

// Expedited Trademark Registration form values — one combined Application+Applicant Details
// screen (application number drives brand/class, same as Objection/Protection) + a live side
// preview + an overview/confirm screen, no Documents step. Kept here alongside the other three for
// the same import/no-cycle reason.
export interface ExpeditedApplicantDetailsValues {
    applicationNumber: string;
    // Fetched from the application number (tm_info.tm_applied_for/class) — never typed manually.
    brand: string;
    trademarkClass: string;
    // Calendar-only picker, dd-MM-yyyy.
    applicationDate: string;
    // The selected vendor business's own application_id — the Select's value, not sent as-is.
    applicantBusinessId: string;
    // Derived from the selected business (business name, or "<name> Proprietor of <trade name>"
    // for Proprietorship) — this is what actually goes in the payload as applicant_name.
    applicantName: string;
    // Constitution of the selected business — payload's entity_type; also decides whether
    // authorizedPerson is auto-filled/locked (Individual, Proprietorship) or user-entered.
    entityType: string;
    salutation: string;
    // No confirmed "people mapped to this business" API yet (see
    // ExpeditedApplicationDetailsStep's own comment) — plain text, same placeholder approach
    // Objection's own authorizedPerson uses, except auto-filled/locked for Individual/Proprietorship.
    authorizedPerson: string;
    applicantAddress: string;
    declarationReason: string;
}

// FSSAI Registration form values — shared across both numbered steps (Business Info, Address
// Info), same "one Formik object split across steps" shape Trademark Registration already uses
// for ApplicantDetailsValues. Kept here alongside the others for the same import/no-cycle reason.
export interface FssaiApplicantDetailsValues {
    businessApplicationId: string;
    salutation: string;
    entityType: string;
    authorizedPersonId: string;
    authorizedPerson: string;
    kindOfBusinessIds: string[];
    foodProductIds: string[];
    filingMethod: string;
    numberOfYears: string;
    // Only visible/required when filingMethod is Tatkal (doc §5 Step 5).
    pan: string;
    aadhaar: string;
    // Address Info (step 2) — doc §6 Step 6. State/District/Sub Division/Village are selected from
    // the dedicated FSSAI location cascade (smartform/common) — stateId/districtId/subDivisionId
    // drive the next dropdown's fetch, state/district/subDivision/village are the matching display
    // names (also what gets filed).
    address: string;
    state: string;
    stateId: string;
    pincode: string;
    district: string;
    districtId: string;
    subDivision: string;
    subDivisionId: string;
    village: string;
    villageId: string;
    documents: Record<string, FssaiUploadedDocument | null>;
}

export interface FssaiUploadedDocument {
    docUrl: string | null;
    fileName: string;
}

// Import Export Code form values — one combined Application Details screen (doc §6.1) + a
// Documents tab + Preview, no payment step. Kept here alongside the other three for the same
// import/no-cycle reason.
export interface IecApplicantDetailsValues {
    // Vendor application_id of the business selected from the Business dropdown (same mechanism
    // as Trademark Registration's own "Trademark Owner" field) — picking one prefills entityType
    // and the business name below, same as ApplicantDetailsStep/applyBusinessToValues does there.
    businessApplicationId: string;
    salutation: string;
    // Prefilled from the selected business's own constitution (doc §7.2's document-requirement
    // matrix reads this) — editable in case the vendor's own data is wrong, same as Trademark's
    // entityType field.
    entityType: string;
    // The selected person's own reference (Picker's value) — not sent as-is, used to re-fetch
    // their profile (Load Authorised Person Profile) and to open People profile (Update).
    authorizedPersonId: string;
    // Display name actually shown in the picker/preview/verification paragraph.
    authorizedPerson: string;
    // At least one of Import, Export, Others (doc §3).
    preferredSectors: string[];
    // Each required only while its own sector is selected (doc §4) — hidden values are cleared,
    // not just hidden, so a deselect doesn't leave stale data behind on save.
    importDetails: string[];
    exportDetails: string[];
    othersDetails: string[];
}
// UDYAM Registration — a three-step wizard (Form 1 / Form 2 / Form 3) rather than the
// single-screen shape the other filing forms use. See utils/udyamForm.ts for the step split.

// One address block. Figure 2's unit block has no Block field; the shape is shared and Block is
// simply not rendered for the unit.
export interface UdyamAddress {
    flatDoorNo: string;
    buildingName: string;
    villageTown: string;
    block: string;
    roadStreet: string;
    city: string;
    state: string;
    district: string;
    pinCode: string;
}

// Preview-only, loaded from the business's bank record (doc §6.4) — never typed on any step.
export interface UdyamBankSnapshot {
    // Account holder name and SAVINGS/CURRENT — required by the vendor's Bank Account Update API.
    accountName: string;
    accountType: string;
    bankName: string;
    bankAccountNumber: string;
    ifscCode: string;
}

// Values are the NIC dropdown's own "<code>-<label>" strings.
export interface UdyamNicCode {
    activity: string;
    nic2: string;
    nic4: string;
    nic5: string;
}
export interface UdyamValues {
    // --- Form 1: enterprise and person ---
    // Loaded from the business; the trade name when the entity is a proprietorship.
    companyName: string;
    salutation: string;
    // The selected person's vendor id (doc §6.1 picker). Driven by the Authorized Person select;
    // Add Person creates one when the business has none.
    authorisedPersonId: string;
    // The selected person's display name, copied onto the application so the preview and the
    // verification statement survive a reload without re-reading the picker.
    authorisedPerson: string;
    // Off the selected person's people record (doc §6.5) — the Smart Form's date_of_birth.
    authorisedPersonDob: string;
    // Letters and spaces only (doc §10.2).
    nameAsPerAadhaar: string;
    businessActivity: string;
    // Three independent figures — the form never sums them and never derives an MSME class.
    wdv: string;
    exclusionCost: string;
    totalTurnover: string;
    organisationType: string;
    mobile: string;
    email: string;
    gender: string;
    divyang: string;
    // Personal PAN (P) for Proprietary, HUF's own PAN (H) for HUF, entity PAN otherwise.
    pan: string;
    incorporationDate: string;
    socialCategory: string;
    gstin: string;
    // 'N/A' | 'EM-II' | 'Previous UAM'; the number is required unless N/A.
    previousRegistration: string;
    previousRegistrationNumber: string;

    // --- Form 2: addresses ---
    businessAddress: UdyamAddress;
    // Governs whether the unit address block is required; Unit Name is asked either way.
    plantSameAsBusinessAddress: boolean;
    unitName: string;
    unitAddress: UdyamAddress;

    // --- Form 3: commencement, NIC, employees ---
    // Required only when commencedOperations is 'Yes'.
    commencementDate: string;
    commencedOperations: string;
    majorActivity: string;
    // One row per NIC code; each row is its own activity -> 2 -> 4 -> 5-digit cascade.
    nicCodes: UdyamNicCode[];
    maleEmployees: string;
    femaleEmployees: string;
    otherEmployees: string;

    // --- Preview only ---
    // 12 digits, taken from the selected person, never typed here (doc §7).
    aadhaarNumber: string;
    bank: UdyamBankSnapshot;
}

// One uploaded paper on an application, as stored under applicationData.applicationDocuments and
// rendered on the Documents tab.
export interface UploadedDocument {
    fileUrl: string | null;
    fileName: string;
}

export interface PtUploadedDocument {
    docUrl: string | null;
    fileName: string;
}

// Keyed by the vendor's document_Nid (see VendorServiceDocument in apis/index.ts) — same
// plain-Partial-record shape as GstDocuments, for the same utils -> types no-cycle reason.
export type PtDocuments = Record<string, PtUploadedDocument | null>;

// Professional Tax Registration (Professional-Tax-Registration.pdf) — single business + single
// Authorized Person (picked from the common vendor-director picker, same as GST
// Cancellation/Amendment — see selectedDirectorId/authorizedPerson comment on GstCancellationValues),
// one Main step covering §6's six required answers, a Documents step (every configured document
// type, not filtered to a required subset the way ESI/PF narrow theirs — see §10), and Review &
// Submit. Business Name/entityType/state/district/promoters are loaded (vendorBusiness/directors in
// usePtApplicationData.ts), never part of this values object — only what the user actually answers
// lives here, same split Cancellation/Amendment use.
export interface PtApplicationValues {
    certificateType: string;
    salutation: string;
    selectedDirectorId: string;
    authorizedPerson: string;
    // Taken from the selected director's own record (§8's "Mobile number" row) — not shown as its
    // own field, carried through to the filing payload only.
    mobileNumber: string;
    natureOfBusinessActivity: string[];
    femaleEmployeesCount: string;
    maleEmployeesCount: string;
    // §6.1 — shown/required only while the loaded business district is Chennai; cleared before
    // save otherwise (see utils/ptForm.ts's clearChennaiFields).
    propertyTaxNumberAvailable: string;
    propertyTaxNumber: string;
    doorNo: string;
    zone: string;
    wardOrDivision: string;
    area: string;
    locality: string;
    street: string;
    chennaiPincode: string;
    categoryType: string;
    categorySubType: string;
    dateOfCommencement: string;
    halfYearlyGrossIncome: string;
    // Step 2 — Documents. Every vendor-configured document type is listed (not narrowed to a
    // required subset like ESI/PF's Documents step) — see getPtMissingRequiredDocuments in
    // utils/ptForm.ts for what actually blocks Continue.
    documents: PtDocuments;
    // Step 3 — Review & Submit.
    filingConfirmed: boolean;
}

export interface FssaiLicenseApplicantDetailsValues {
    businessApplicationId: string;
    salutation: string;
    entityType: string;
    authorizedPersonId: string;
    authorizedPerson: string;
    licenseType: string;
    kindOfBusinessIds: string[];
    foodProductIds: string[];
    filingMethod: string;
    numberOfYears: string;
    gstin: string;
    cinLlpin: string;
    address: string;
    state: string;
    stateId: string;
    pincode: string;
    district: string;
    districtId: string;
    subDivision: string;
    subDivisionId: string;
    village: string;
    villageId: string;
    documents: Record<string, FssaiUploadedDocument | null>;
}
