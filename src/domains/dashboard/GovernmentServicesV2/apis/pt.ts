import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

// Professional Tax Registration's own API functions — kept separate from apis/index.ts (shared
// catalog/business/document calls), mirroring apis/objection.ts's own file split.

// Document upload reuses the already-generic /objection-document route (uploadObjectionDocumentV2
// resolves service_id from vendorCatalogId server-side and stores the result keyed by documentNid —
// see purchase/controllers/corporate/govtServicesV2.js) rather than a new PT-specific route, same
// reuse ESI/PF's own uploadEsiDocumentApi/uploadPfDocumentApi settled on — zero backend change
// needed for uploads.
export const uploadPtDocumentApi = async (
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

// Files the Professional Tax Smart Form and marks the application COMPLETED — same
// vendorCatalogId/applicationRowId pattern as submitGstFilingApi/submitEsiFilingV2's own FE
// wrapper. §13.2's own email-code filing confirmation has no generic backend endpoint yet (a
// generic govt-services filing-OTP route was built once but never reached dev — see
// purchase/utils/govtServiceKind.js's git history — so Submit here files directly on confirmation,
// the same direct-submit pattern GST Registration/Cancellation/Amendment already use, rather than
// wiring up a backend contract that doesn't exist yet).
export const submitPtFilingApi = async (
    userId: string | number,
    userType: string,
    vendorCatalogId: string,
    formData: Record<string, unknown>,
    applicationRowId?: number | null
): Promise<{ applicationId: number } | null> => {
    try {
        const resp: SuccessGenericResponse<{ applicationId: number }> = await ApiClient.post(
            `${userType}/${userId}/purchase/govt-services/v2/pt-filing`,
            { vendorCatalogId, formData, ...(applicationRowId ? { applicationRowId } : {}) }
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};
