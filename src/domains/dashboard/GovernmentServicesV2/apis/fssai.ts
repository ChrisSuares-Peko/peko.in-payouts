import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

// FSSAI Registration's own API functions — kept separate from apis/index.ts (Trademark
// Registration + shared catalog/business calls), apis/objection.ts, mirroring components/fssai/'s
// own folder. Backed by purchase's govtServicesFssaiV2.js. Filing itself (submitFssaiFilingApi,
// below) is a direct Smart Form submission, same as Trademark Registration/Objection — no OTP/
// email confirmation step.

// Doc §4.2 "Load Authorised Person List" — relationship/role drives the blocked-role rejection
// (doc §8 Step 2's table) on the client before a selection is even sent anywhere.
export interface FssaiPerson {
    id: string;
    name: string;
    email?: string;
    designation?: string;
    // Lowercased key into BLOCKED_PERSON_ROLE_MESSAGES when this person cannot be the authorised
    // person (witness/nominee/shareholder/representative/employee); undefined for anyone else.
    blockedRole?: string;
}

export const getFssaiAuthorizedPersonListApi = async (
    userId: string | number,
    userType: string
): Promise<FssaiPerson[]> => {
    try {
        const resp: SuccessGenericResponse<{ people: FssaiPerson[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/fssai/people`
        );
        return resp.data?.people ?? [];
    } catch {
        return [];
    }
};

// Doc §4.2 "Load Authorised Person Profile" — display name, salutation, and whether every
// people-profile field (doc §6.6) required for filing is actually present.
export interface FssaiPersonProfile {
    id: string;
    displayName: string;
    isComplete: boolean;
    salutation: string | null;
    firstName: string | null;
    middleName: string | null;
    lastName: string | null;
    dateOfBirth: string | null;
    qualification: string | null;
    occupation: string | null;
    email: string | null;
    isdCode: string | null;
    mobile: string | null;
    citizenship: 'India' | 'Other' | null;
    pan: string | null;
    passport: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    // Not in doc §6.6's own field table, but required for doc §8 Step 2's blocked-role rejection
    // to have anything to check — witness/nominee/shareholder/representative/employee (lowercased)
    // block this person from being picked as authorised person; anything else is permitted.
    relationship: string | null;
}

export const getFssaiAuthorizedPersonProfileApi = async (
    userId: string | number,
    userType: string,
    personId: string
): Promise<FssaiPersonProfile | null> => {
    try {
        const resp: SuccessGenericResponse<FssaiPersonProfile> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/fssai/people/${personId}`
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};

// Doc §6.6 — People profile "Update" screen's own save, create (no id) or edit (with id).
export interface FssaiPersonFormValues {
    id?: string;
    salutation: string;
    firstName: string;
    middleName?: string;
    lastName: string;
    dateOfBirth: string;
    qualification: string;
    occupation: string;
    email: string;
    isdCode?: string;
    mobile: string;
    citizenship: 'India' | 'Other';
    pan?: string;
    passport?: string;
    addressLine1?: string;
    addressLine2?: string;
    relationship: string;
}

export const saveFssaiAuthorizedPersonApi = async (
    userId: string | number,
    userType: string,
    person: FssaiPersonFormValues
): Promise<{ id: string } | null> => {
    try {
        const resp: SuccessGenericResponse<{ id: string }> = await ApiClient.post(
            `${userType}/${userId}/purchase/govt-services/v2/fssai/people`,
            person
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};


export interface FssaiKindOfBusinessRow {
    id: string;
    type: string;
    category: string;
    tier: string;
}

export const getFssaiKindOfBusinessApi = async (
    userId: string | number,
    userType: string,
    vendorCatalogId: string
): Promise<FssaiKindOfBusinessRow[]> => {
    try {
        const resp: SuccessGenericResponse<{ kindOfBusiness: FssaiKindOfBusinessRow[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/fssai/kind-of-business`,
            { params: { vendorCatalogId } }
        );
        return resp.data?.kindOfBusiness ?? [];
    } catch {
        return [];
    }
};

// Doc §4.2 "Load Food Product Catalogue" — search-only (hundreds of named products), unlike the
// fixed Kind-of-Business catalogue which is hardcoded in utils/fssaiForm.ts.
export interface FssaiFoodProduct {
    id: string;
    name: string;
    foodCategoryGroup: string;
    foodSubCategory: string;
    fssrNumber: string;
}

export const searchFssaiFoodProductsApi = async (
    userId: string | number,
    userType: string,
    search: string,
    vendorCatalogId: string
): Promise<FssaiFoodProduct[]> => {
    try {
        const resp: SuccessGenericResponse<{ products: FssaiFoodProduct[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/fssai/food-products`,
            { params: { search, vendorCatalogId } }
        );
        return resp.data?.products ?? [];
    } catch {
        return [];
    }
};

// FSSAI's own State -> District -> Sub Division -> Village location cascade
// (smartform/common) — replaces the generic pincode lookup for these four Address Info fields.
// Each level's id drives the next level's fetch. The backend already maps the vendor's response
// to {id, name} per level.
export interface FssaiLocationOption {
    id: string;
    name: string;
}

export const getFssaiStatesApi = async (
    userId: string | number,
    userType: string
): Promise<FssaiLocationOption[]> => {
    try {
        const resp: SuccessGenericResponse<{ states: FssaiLocationOption[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/fssai/states`
        );
        return resp.data?.states ?? [];
    } catch {
        return [];
    }
};

export const getFssaiDistrictsApi = async (
    userId: string | number,
    userType: string,
    stateId: string
): Promise<FssaiLocationOption[]> => {
    try {
        const resp: SuccessGenericResponse<{ districts: FssaiLocationOption[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/fssai/districts`,
            { params: { state_id: stateId } }
        );
        return resp.data?.districts ?? [];
    } catch {
        return [];
    }
};

export const getFssaiSubdivisionsApi = async (
    userId: string | number,
    userType: string,
    districtId: string
): Promise<FssaiLocationOption[]> => {
    try {
        const resp: SuccessGenericResponse<{ subdivisions: FssaiLocationOption[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/fssai/subdivisions`,
            { params: { district_id: districtId } }
        );
        return resp.data?.subdivisions ?? [];
    } catch {
        return [];
    }
};

export const getFssaiVillagesApi = async (
    userId: string | number,
    userType: string,
    subDivisionId: string
): Promise<FssaiLocationOption[]> => {
    try {
        const resp: SuccessGenericResponse<{ villages: FssaiLocationOption[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/fssai/villages`,
            { params: { subdivision_id: subDivisionId } }
        );
        return resp.data?.villages ?? [];
    } catch {
        return [];
    }
};


export const uploadFssaiDocumentApi = async (
    userId: string | number,
    userType: string,
    vendorCatalogId: string,
    fileBase64: string,
    fileName: string,
    documentNid: number | string,
    docName: string,
    applicationRowId?: number | null
): Promise<{ fileUrl: string | null } | null> => {
    try {
        const resp: SuccessGenericResponse<{ fileUrl: string | null }> = await ApiClient.post(
            `${userType}/${userId}/purchase/govt-services/v2/objection-document`,
            {
                vendorCatalogId,
                fileBase64,
                fileName,
                documentNid,
                docName,
                ...(applicationRowId ? { applicationRowId } : {}),
            }
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};

// Preview step's Submit — files the FSSAI Registration Smart Form (purchase's
// submitFssaiFilingV2/buildFssaiSmartFormBody) and marks the application COMPLETED. Same contract
// as submitTrademarkFilingApi in apis/index.ts: vendorCatalogId is selectedService.accessKey.
export const submitFssaiFilingApi = async (
    userId: string | number,
    userType: string,
    vendorCatalogId: string,
    formData: Record<string, unknown>,
    applicationRowId?: number | null
): Promise<{ applicationId: number } | null> => {
    try {
        const resp: SuccessGenericResponse<{ applicationId: number }> = await ApiClient.post(
            `${userType}/${userId}/purchase/govt-services/v2/fssai-filing`,
            { vendorCatalogId, formData, ...(applicationRowId ? { applicationRowId } : {}) }
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};
