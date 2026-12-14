import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { FssaiFoodProduct, FssaiKindOfBusinessRow } from './fssai';

export const getFssaiLicenseKindOfBusinessApi = async (
    userId: string | number,
    userType: string,
    vendorCatalogId: string
): Promise<FssaiKindOfBusinessRow[]> => {
    try {
        const resp: SuccessGenericResponse<{ kindOfBusiness: FssaiKindOfBusinessRow[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/fssai-license/kind-of-business`,
            { params: { vendorCatalogId } }
        );
        return resp.data?.kindOfBusiness ?? [];
    } catch {
        return [];
    }
};

export const searchFssaiLicenseFoodProductsApi = async (
    userId: string | number,
    userType: string,
    search: string,
    vendorCatalogId: string
): Promise<FssaiFoodProduct[]> => {
    try {
        const resp: SuccessGenericResponse<{ products: FssaiFoodProduct[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/fssai-license/food-products`,
            { params: { search, vendorCatalogId } }
        );
        return resp.data?.products ?? [];
    } catch {
        return [];
    }
};

export const submitFssaiLicenseFilingApi = async (
    userId: string | number,
    userType: string,
    vendorCatalogId: string,
    formData: Record<string, unknown>,
    applicationRowId?: number | null
): Promise<{ applicationId: number } | null> => {
    try {
        const resp: SuccessGenericResponse<{ applicationId: number }> = await ApiClient.post(
            `${userType}/${userId}/purchase/govt-services/v2/fssai-license-filing`,
            { vendorCatalogId, formData, ...(applicationRowId ? { applicationRowId } : {}) }
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};
