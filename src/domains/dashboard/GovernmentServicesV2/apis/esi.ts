import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

export interface EsiBusinessActivity {
    code: string;
    label: string;
}

export const getEsiBusinessActivitiesApi = async (
    userId: string | number,
    userType: string,
    level: number = 4
): Promise<EsiBusinessActivity[]> => {
    try {
        const resp: SuccessGenericResponse<{ activities: EsiBusinessActivity[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/esi/business-activities`,
            { params: { level } }
        );
        return resp.data?.activities ?? [];
    } catch {
        return [];
    }
};

// Uploads a Documents-step file against the vendor's Service Document checklist. Reuses the
// generic objection-document endpoint (govtServicesV2.js#uploadObjectionDocumentV2) — it already
// resolves service_id from vendorCatalogId and takes a document_Nid, so no ESI-specific upload
// route is needed.
export const uploadEsiDocumentApi = async (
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

export const submitEsiFilingApi = async (
    userId: string | number,
    userType: string,
    vendorCatalogId: string,
    formData: Record<string, unknown>,
    applicationRowId?: number | null
): Promise<{ applicationId: number } | null> => {
    try {
        const resp: SuccessGenericResponse<{ applicationId: number }> = await ApiClient.post(
            `${userType}/${userId}/purchase/govt-services/v2/esi-filing`,
            { vendorCatalogId, formData, ...(applicationRowId ? { applicationRowId } : {}) }
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};
