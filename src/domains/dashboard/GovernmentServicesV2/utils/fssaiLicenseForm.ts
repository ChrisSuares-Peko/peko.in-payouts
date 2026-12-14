import { accessKeys } from '@src/utils/accessKeys';

import { FssaiLicenseApplicantDetailsValues } from '../types';
import { getFssaiRequiredDocuments } from './fssaiForm';

export const FSSAI_LICENSE_STEP_TITLES = ['Business Info', 'Address Info', 'Documents', 'Review & Submit'];

export const getFssaiLicenseType = (accessKey?: string | null): 'State' | 'Central' =>
    accessKey === accessKeys.fssaiCentral ? 'Central' : 'State';

export const getFssaiVendorLicenseType = (accessKey?: string | null): string =>
    getFssaiLicenseType(accessKey) === 'Central' ? 'FSSAI License Central' : 'FSSAI License State';


export const getFssaiLicenseRequiredDocuments = <T extends { doc_name: string }>(
    documents: T[],
    entityType?: string | null
): T[] => {
    const filtered = getFssaiRequiredDocuments(documents, entityType);
    return filtered.length > 0 ? filtered : documents;
};

export const EMPTY_FSSAI_LICENSE_VALUES: FssaiLicenseApplicantDetailsValues = {
    businessApplicationId: '',
    salutation: '',
    entityType: '',
    authorizedPersonId: '',
    authorizedPerson: '',
    licenseType: '',
    kindOfBusinessIds: [],
    foodProductIds: [],
    filingMethod: 'Online',
    numberOfYears: '3',
    gstin: '',
    cinLlpin: '',
    address: '',
    state: '',
    stateId: '',
    pincode: '',
    district: '',
    districtId: '',
    subDivision: '',
    subDivisionId: '',
    village: '',
    villageId: '',
    documents: {},
};
