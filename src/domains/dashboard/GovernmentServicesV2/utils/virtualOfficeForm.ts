import { INDIAN_STATES } from '@utils/indianLocations';

import { VendorDirector, VendorServiceDocument } from '../apis';
import { PersonKycDocument } from '../apis/peopleKyc';
import { VirtualOfficeFormValues } from '../types/virtualOffice';

export const VIRTUAL_OFFICE_STEP_TITLES = ['Application Details', 'Review & Submit'];
export const FORM_STEP = 0;
export const REVIEW_STEP = 1;

// Doc §6.1 says "from the form layout"; IndiaFilings hasn't said which API serves it, so all states.
export const VIRTUAL_OFFICE_STATE_OPTIONS = INDIAN_STATES.map((state) => ({ label: state.name, value: state.name }));

const STATES_LONGEST_FIRST = INDIAN_STATES.map((state) => state.name).sort((a, b) => b.length - a.length);

// The paid plan already fixes the state. Variants read "Kerala", "Andhra Pradesh - Vijayawada", or put it
// in the service name ("Virtual Office - Maharashtra" / "Goregaon East"); '' when none is named ("Mysuru").
export const stateForPlan = (serviceName?: string | null, variantName?: string | null): string => {
    const label = `${serviceName ?? ''} ${variantName ?? ''}`.toLowerCase();
    return STATES_LONGEST_FIRST.find((state) => new RegExp(`\\b${state.toLowerCase()}\\b`).test(label)) ?? '';
};

// Doc §7 / §11.2 copy.
export const WITNESS_AS_AUTHORIZED_ROLE = 'Witness can only be selected in Witness 1 or Witness 2.';
export const SAME_WITNESS = 'Witness 1 and Witness 2 cannot be the same person.';

export const isWitnessRole = (relationship?: string): boolean => /witness/i.test(relationship ?? '');

// Doc §9. LLP is checked before partnership: "Limited Liability Partnership" is an LLP, not a firm.
const INCORPORATION_CERTIFICATE = /incorporation\s+certificate|certificate\s+of\s+incorporation/i;
const PARTNERSHIP_DEED = /partnership\s+deed/i;

const requiredConstitutionProof = (entityType: string): RegExp | null => {
    const entity = entityType.toLowerCase();
    if (entity.includes('llp') || entity.includes('limited liability')) return INCORPORATION_CERTIFICATE;
    if (entity.includes('partnership')) return PARTNERSHIP_DEED;
    if (/company|private|public|opc|section\s*8|\bltd\b|\bpvt\b/.test(entity)) return INCORPORATION_CERTIFICATE;
    return null;
};

// Only the constitution proof is forced; the rest of the vendor's list stays optional, as in
// Startup India / Business Registration.
export const isDocumentRequired = (doc: VendorServiceDocument, entityType: string): boolean =>
    requiredConstitutionProof(entityType)?.test(doc.doc_name) ?? false;

// IndiaFilings (14-12 reply) overrides doc §9: only PAN and Aadhaar, whatever the checklist marks mandatory.
export const requiredPartnerDocuments = (documents: PersonKycDocument[]) =>
    documents.filter((doc) => {
        const type = doc.documentType.toLowerCase();
        return type === 'pan' || (/aadha?ar/.test(type) && !/zip/.test(type));
    });

// Doc §11.1 check B, limited to what Add Person collects (no address/city/state there). Catches people
// created outside our modal. PAN only for Indian citizens (§6.3).
export const missingAuthorisedPersonFields = (person: VendorDirector): string[] => {
    const isIndian = !person.citizenship || /^ind/i.test(person.citizenship.trim());
    const fields: [string, string | undefined, boolean][] = [
        ['PAN', person.pan, isIndian],
        ['Email', person.email, true],
        ['Mobile', person.mobile, true],
    ];
    return fields.filter(([, value, isNeeded]) => isNeeded && !String(value ?? '').trim()).map(([label]) => label);
};

export const verificationText =(authorizedPerson: string) =>
    `I, ${authorizedPerson}, solemnly affirm and declare that the information submitted herein is authentic, accurate, and complete to the best of my knowledge and belief. This document, prepared on the basis of the provided information, is intended for submission to the relevant regulatory authorities. I confirm that I have thoroughly reviewed and understood all the contents of this document prior to its filing.`;

export const EMPTY_VIRTUAL_OFFICE_VALUES: VirtualOfficeFormValues = {
    businessApplicationId: '',
    entityType: '',
    salutation: '',
    authorizedPersonId: '',
    authorizedPerson: '',
    witness1Salutation: '',
    witness1Id: '',
    witness1: '',
    witness2Salutation: '',
    witness2Id: '',
    witness2: '',
    virtualOfficeState: '',
};
