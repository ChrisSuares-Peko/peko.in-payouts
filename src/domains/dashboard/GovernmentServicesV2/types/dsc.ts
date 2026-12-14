// The applicant / authorised person, copied from their IndiaFilings people record — never typed on
// the DSC form (doc §7.2). Kept on the draft so the summary survives a reload.
export interface DscPersonSnapshot {
    peopleId: string;
    fullName: string;
    salutation: string;
    // DD-MM-YYYY, the only format the doc ever displays (§7.2, §11).
    dateOfBirth: string;
    mobile: string;
    email: string;
    // PAN on the Indian path, passport on the non-Indian one — never both (§14, §16.A).
    pan: string;
    passportNumber: string;
    residency: string;
    citizenship: string;
    // Required on the people profile (doc §8.1); checked before Continue, never edited here.
    qualification: string;
    occupation: string;
}

export interface DscIndividualValues {
    // Shown only on the Indian path (§9.1).
    filingType: string;
    // Typed on the form for Indian applicants — the vendor template doesn't take it from the people record.
    aadhaarNumber: string;
    // Token shipping address — deliberately NOT the person's residential address (§9.2).
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    // Pre-assigned by the vendor and only displayed; there is no CA picker (§9.3).
    certificateAuthority: string;
    person: DscPersonSnapshot;
}

// Digital Signature — Company. Loaded from the business record, never typed (doc §6.2); entity
// type decides the required document set (§7.2).
export interface DscBusinessSnapshot {
    businessName: string;
    pan: string;
    entityType: string;
    // Registered address — for the Board Resolution, not the token shipping address (§8).
    registeredAddress: string;
}

export interface DscCompanyValues {
    salutation: string;
    // The picker's selection key. The chosen person's details are copied into authorisedPerson
    // below so the preview and the verification statement survive a reload (doc §5 Step 2).
    authorisedPersonId: string;
    // Token shipping address — separate from the company's registered address (doc §5 Step 3).
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    certificateAuthority: string;
    business: DscBusinessSnapshot;
    // Same shape as the Individual flow's person, so one preview row set serves both.
    authorisedPerson: DscPersonSnapshot;
}
