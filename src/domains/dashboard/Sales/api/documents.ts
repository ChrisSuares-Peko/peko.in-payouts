import { SuccessGenericResponse, UserPayload, CommonFileBuffer } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { InvoiceCopy } from '../constants/documentDetails';
import { DOCUMENT_SERVICE } from '../constants/documentService';
import { CancelCheckResult } from '../types/cancelInvoice';
import { CreateDocumentPayload, CustomerOption } from '../types/createDocument';
import { GetDocumentByIdResponse } from '../types/documentDetails';
import {
    DocumentType,
    GetAllDocumentsPayload,
    GetAllDocumentsResponse,
    InvoiceStats,
    QuotationStats,
    SalesOrderStats,
} from '../types/documents';

export const getNextDocumentNumberApi = async (
    payload: UserPayload & { documentType: DocumentType }
) => {
    try {
        const { userId, userType, documentType } = payload;
        const resp: SuccessGenericResponse<{ nextNumber: string }> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/next-number`,
            { params: { documentType } }
        );
        return resp.status ? resp.data : false;
    } catch {
        return false;
    }
};

export const getAllCustomersForSelect = async (payload: UserPayload) => {
    try {
        const { userId, userType } = payload;
        const resp: SuccessGenericResponse<CustomerOption[]> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/customers`
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const getAllDocuments = async (payload: UserPayload & GetAllDocumentsPayload) => {
    try {
        const { userId, userType, endDate, startDate, ...rest } = payload;
        const resp: SuccessGenericResponse<GetAllDocumentsResponse> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/all`,
            {
                params: {
                    ...rest,
                    to: endDate,
                    from: startDate,
                    service: DOCUMENT_SERVICE,
                },
            }
        );
        return resp.data;
    } catch {
        return false;
    }
};

// CSV / Excel of the invoice list with its current filters (every page, up to 5,000 rows).
export const exportDocumentsApi = async (
    payload: UserPayload & GetAllDocumentsPayload & { format: 'csv' | 'excel' }
): Promise<{ success: true; file: CommonFileBuffer } | { success: false; message?: string }> => {
    try {
        const { userId, userType, endDate, startDate, ...rest } = payload;
        const resp: SuccessGenericResponse<CommonFileBuffer> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/export`,
            {
                params: {
                    ...rest,
                    // Paging doesn't apply to an export (undefined params aren't sent).
                    page: undefined,
                    itemsPerPage: undefined,
                    to: endDate,
                    from: startDate,
                    service: DOCUMENT_SERVICE,
                },
            }
        );
        return { success: true, file: resp.data };
    } catch (error: any) {
        return { success: false, message: error?.response?.data?.message };
    }
};

export const getDocumentById = async (payload: UserPayload & { documentId: string }) => {
    try {
        const { userId, userType, documentId } = payload;
        const resp: SuccessGenericResponse<GetDocumentByIdResponse> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${documentId}`,
            { params: { service: DOCUMENT_SERVICE } }
        );
        return resp.status ? resp.data : false;
    } catch {
        return false;
    }
};

export const createDocument = async (
    payload: UserPayload & CreateDocumentPayload
): Promise<
    SuccessGenericResponse<{ id?: string; field?: string; alreadySaved?: boolean }> | false
> => {
    try {
        const { userId, userType, ...body } = payload;
        // Tagged as a Sales document (invoice / quotation) so Invoicing doesn't list it.
        const resp: SuccessGenericResponse<{ id: string; alreadySaved?: boolean }> =
            await ApiClient.post(`${userType}/${userId}/officeAndBusiness/invoicing/v2`, {
                ...body,
                service: DOCUMENT_SERVICE,
            });
        return resp;
    } catch (err) {
        // Hand back the server's error body (message, and data.field when it belongs to a
        // specific input) instead of swallowing it, so the form can show it.
        const data = (err as { response?: { data?: SuccessGenericResponse<{ field?: string }> } })
            ?.response?.data;
        // A gateway timeout (503/504) comes back as an HTML page, not our JSON, so treat it like
        // no answer at all (false): the form then says the save couldn't be confirmed.
        return data && typeof data === 'object' && 'status' in data ? data : false;
    }
};

// A failed save whose server error names a field (e.g. a duplicate customer phone) is returned
// so the form can show the message under that input. Every other failure stays `false`; the
// global interceptor has already shown its toast either way.
export type DocumentFieldError = { fieldError: { field: string; message: string } };

const toFieldError = (error: any): false | DocumentFieldError => {
    const body = error?.response?.data;
    return body?.data?.field
        ? { fieldError: { field: String(body.data.field), message: body.message || '' } }
        : false;
};

export const updateDocument = async (
    payload: UserPayload & CreateDocumentPayload & { documentId: string }
) => {
    try {
        const { userId, userType, documentId, ...body } = payload;
        const resp: SuccessGenericResponse<{ id: string; field?: string }> = await ApiClient.put(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${documentId}`,
            body
        );
        return resp;
    } catch (error: any) {
        return toFieldError(error);
    }
};

export const updateDocumentStatus = async (
    payload: UserPayload & { documentId: string; status: string }
) => {
    try {
        const { userId, userType, documentId, status } = payload;
        const resp: SuccessGenericResponse<{ invoiceId: number; status: string }> =
            await ApiClient.patch(
                `${userType}/${userId}/officeAndBusiness/invoicing/v2/${documentId}/status`,
                { status }
            );
        return resp;
    } catch {
        return false;
    }
};

// Mark as Paid from the list: the server records one payment for the balance due, dated and
// tagged with the method / reference picked in the dialog.
export const markDocumentAsPaid = async (
    payload: UserPayload & {
        documentId: string;
        paymentDate?: string;
        paymentMethod?: string;
        referenceId?: string;
    }
): Promise<boolean> => {
    try {
        const { userId, userType, documentId, paymentDate, paymentMethod, referenceId } = payload;
        await ApiClient.patch(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${documentId}/status`,
            {
                status: 'PAID',
                ...(paymentDate && { paymentDate }),
                ...(paymentMethod && { paymentMethod }),
                ...(referenceId && { referenceId }),
            }
        );
        return true;
    } catch {
        return false;
    }
};

// One address (`email`) or up to 10 (`emails`); none = the customer's saved email.
export const sendDocumentEmail = async (
    payload: UserPayload & { documentId: string; email?: string; emails?: string[] }
) => {
    try {
        const { userId, userType, documentId, email, emails } = payload;
        let body;
        if (emails?.length) body = { emails };
        else if (email) body = { email };
        const resp: SuccessGenericResponse<{}> = await ApiClient.post(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${documentId}/send-email`,
            body
        );
        return resp;
    } catch {
        return false;
    }
};

export const downloadDocumentPdfApi = async (
    // copy: which Rule 48 copy to print (Original / Duplicate / Triplicate); server defaults to Original.
    payload: UserPayload & { documentId: string; type?: string; copy?: InvoiceCopy }
) => {
    try {
        const { userId, userType, documentId, type, copy } = payload;
        const resp: SuccessGenericResponse<CommonFileBuffer> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/downloadInvoice/${documentId}`,
            { params: type || copy ? { type, copy } : undefined }
        );
        return resp;
    } catch (error: any) {
        // false = the server answered with an error body (the global interceptor already showed
        // its message); null = no body at all (timeout / network), which the caller must report.
        return error?.response?.data ? false : null;
    }
};

export const getInvoiceStats = async (payload: UserPayload) => {
    try {
        const { userId, userType } = payload;
        const resp: SuccessGenericResponse<InvoiceStats> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/dashboard`,
            { params: { service: DOCUMENT_SERVICE } }
        );
        return resp.status ? resp.data : null;
    } catch {
        return null;
    }
};

export const getSalesOrderStats = async (payload: UserPayload) => {
    try {
        const { userId, userType } = payload;
        const resp: SuccessGenericResponse<SalesOrderStats> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/sales-order/dashboard`
        );
        return resp.status ? resp.data : null;
    } catch {
        return null;
    }
};

export const getQuotationStats = async (payload: UserPayload) => {
    try {
        const { userId, userType } = payload;
        const resp: SuccessGenericResponse<QuotationStats> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/quotation/dashboard`,
            { params: { service: DOCUMENT_SERVICE } }
        );
        return resp.status ? resp.data : null;
    } catch {
        return null;
    }
};

export const deleteDocumentApi = async (payload: UserPayload & { documentId: string }) => {
    try {
        const { userId, userType, documentId } = payload;
        const resp: SuccessGenericResponse<{}> = await ApiClient.delete(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${documentId}`
        );
        return resp;
    } catch {
        return false;
    }
};

// What blocks cancelling an invoice / credit note (payments, credit notes, IRN, …) — the
// cancel dialog shows these instead of the reason form when there are any.
export const getCancelCheckApi = async (payload: UserPayload & { invoiceId: string }) => {
    try {
        const { userId, userType, invoiceId } = payload;
        const resp: SuccessGenericResponse<CancelCheckResult> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}/cancel-check`
        );
        return resp.status ? resp.data : false;
    } catch {
        return false;
    }
};

export const cancelDocumentApi = async (
    payload: UserPayload & { invoiceId: string; reason: string; remark?: string }
) => {
    try {
        const { userId, userType, invoiceId, reason, remark } = payload;
        const resp: SuccessGenericResponse<{ invoiceId: number; status: string }> =
            await ApiClient.post(
                `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}/cancel`,
                { reason, remark: remark || undefined }
            );
        return resp;
    } catch {
        return false;
    }
};

export const restoreInvoiceApi = async (payload: UserPayload & { invoiceId: string }) => {
    try {
        const { userId, userType, invoiceId } = payload;
        const resp: SuccessGenericResponse<{ invoiceId: number; status: string }> =
            await ApiClient.post(
                `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}/restore`
            );
        return resp;
    } catch {
        return false;
    }
};
