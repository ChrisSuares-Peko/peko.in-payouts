import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

export const uploadPanDocumentApi = async (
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

export const submitPanFilingApi = async (
    userId: string | number,
    userType: string,
    vendorCatalogId: string,
    formData: Record<string, unknown>,
    applicationRowId?: number | null
): Promise<{ applicationId: number } | null> => {
    try {
        const resp: SuccessGenericResponse<{ applicationId: number }> = await ApiClient.post(
            `${userType}/${userId}/purchase/govt-services/v2/pan-filing`,
            { vendorCatalogId, formData, ...(applicationRowId ? { applicationRowId } : {}) }
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};
