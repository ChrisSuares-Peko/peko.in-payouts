import { CommonFileBuffer, SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { DOCUMENT_SERVICE } from '../constants/documentService';
import { InvoiceCopy } from '../constants/invoiceDetails';
import { CancelCheckResult } from '../types/cancelInvoice';
import { CreateInvoicePayload, CustomerOption } from '../types/createInvoice';
import {
    CreateCreditNotePayload,
    CreditNoteDashboard,
    EditableCreditNoteStatus,
} from '../types/creditNote';
import { DashboardStats } from '../types/dashboard';
import {
    GetAllInvoicesPayload,
    GetAllInvoicesResponse,
    GetInvoiceByIdResponse,
} from '../types/invoice';
import { GetAllPaymentsReceivedResponse } from '../types/paymentsReceived';

export interface ManualPaymentRecord {
    id: number;
    invoiceId: number;
    amount: string;
    originalAmount?: string;
    paymentMethod: string;
    paymentDate: string;
    referenceId?: string | null;
    notes?: string | null;
    isDeleted: boolean;
    receiptNo?: string | null;
    createdAt?: string;
}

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

// CSV / Excel of the invoice list with its current filters (every page, up to 5,000 rows).
export const exportInvoicesApi = async (
    payload: UserPayload & GetAllInvoicesPayload & { format: 'csv' | 'excel' }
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

export const getAllInvoices = async (payload: UserPayload & GetAllInvoicesPayload) => {
    try {
        const { userId, userType, endDate, startDate, ...rest } = payload;
        const resp: SuccessGenericResponse<GetAllInvoicesResponse> = await ApiClient.get(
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

// `service` overrides the module the invoice is read as — only for a credit note raised from
// SalesX on a SalesX invoice, which Invoicing's own filter would otherwise read as not found.
export const getInvoiceById = async (
    payload: UserPayload & { invoiceId: string; service?: string }
) => {
    try {
        const { userId, userType, invoiceId, service } = payload;
        const resp: SuccessGenericResponse<GetInvoiceByIdResponse> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}`,
            { params: { service: service ?? DOCUMENT_SERVICE } }
        );
        return resp.status ? resp.data : false;
    } catch {
        return false;
    }
};

// A failed save whose server error names a field (e.g. a duplicate customer phone) is returned
// so the form can show the message under that input. Every other failure stays `false`; the
// global interceptor has already shown its toast either way.
export type InvoiceFieldError = { fieldError: { field: string; message: string } };

const toFieldError = (error: any): false | InvoiceFieldError => {
    const body = error?.response?.data;
    return body?.data?.field
        ? { fieldError: { field: String(body.data.field), message: body.message || '' } }
        : false;
};

export const updateInvoice = async (payload: CreateInvoicePayload & { invoiceId: string }) => {
    try {
        const { userId, userType, invoiceId, ...restPayload } = payload;
        const resp: SuccessGenericResponse<{ id: string }> = await ApiClient.put(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}`,
            restPayload
        );
        return resp;
    } catch (error: any) {
        return toFieldError(error);
    }
};

export const downloadInvoicePdfApi = async (
    // copy: which Rule 48 copy to print (Original / Duplicate / Triplicate); server defaults to Original.
    payload: UserPayload & { invoiceId: string; type?: string; copy?: InvoiceCopy }
) => {
    try {
        const { userId, userType, invoiceId, type, copy } = payload;
        const resp: SuccessGenericResponse<CommonFileBuffer> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/downloadInvoice/${invoiceId}`,
            { params: type || copy ? { type, copy } : undefined }
        );
        return resp;
    } catch (error: any) {
        // false = the server answered with an error body (the global interceptor already showed
        // its message); null = no body at all (timeout / network), which the caller must report.
        return error?.response?.data ? false : null;
    }
};

export const downloadCreditNotePdfApi = async (payload: UserPayload & { invoiceId: string }) => {
    try {
        const { userId, userType, invoiceId } = payload;
        const resp: SuccessGenericResponse<CommonFileBuffer> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/credit-notes/download/${invoiceId}`,
            { params: { type: 'download' } }
        );
        return resp;
    } catch {
        return false;
    }
};

export const deleteInvoiceApi = async (payload: UserPayload & { invoiceId: string }) => {
    try {
        const { userId, userType, invoiceId } = payload;
        const resp: SuccessGenericResponse<{}> = await ApiClient.delete(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}`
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

export const createInvoice = async (
    payload: CreateInvoicePayload
): Promise<SuccessGenericResponse<{ id?: string; field?: string }> | false> => {
    try {
        const { userId, userType, ...restPayload } = payload;
        // Tagged as an Invoicing document (invoice / quotation) so Sales doesn't list it.
        const resp: SuccessGenericResponse<{ id: string }> = await ApiClient.post(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2`,
            { ...restPayload, service: DOCUMENT_SERVICE }
        );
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
export const recordManualPaymentApi = async (
    payload: UserPayload & {
        invoiceId: string;
        amount: number;
        paymentMethod: string;
        paymentDate: string;
        referenceId?: string;
        notes?: string;
    }
) => {
    try {
        const { userId, userType, invoiceId, ...body } = payload;
        const resp: SuccessGenericResponse<{}> = await ApiClient.post(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}/manual-payment`,
            body
        );
        return resp;
    } catch {
        return false;
    }
};

export const getInvoicePaymentsApi = async (payload: UserPayload & { invoiceId: string }) => {
    try {
        const { userId, userType, invoiceId } = payload;
        const resp: SuccessGenericResponse<ManualPaymentRecord[]> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}/manual-payment`
        );
        return resp.status ? resp.data : false;
    } catch {
        return false;
    }
};

export const deleteInvoicePaymentApi = async (
    payload: UserPayload & { invoiceId: string; paymentId: string | number }
) => {
    try {
        const { userId, userType, invoiceId, paymentId } = payload;
        const resp: SuccessGenericResponse<{}> = await ApiClient.delete(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}/manual-payment/${paymentId}`
        );
        return resp;
    } catch {
        return false;
    }
};

export const updateCreditNoteStatusApi = async (
    payload: UserPayload & { invoiceId: string; status: EditableCreditNoteStatus }
) => {
    try {
        const { userId, userType, invoiceId, status } = payload;
        const resp: SuccessGenericResponse<{}> = await ApiClient.patch(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}/credit-note-status`,
            { status }
        );
        return resp;
    } catch {
        return false;
    }
};

export const getAllPaymentsReceivedApi = async (
    payload: UserPayload & {
        page?: number;
        itemsPerPage?: number;
        mode?: string;
        customerName?: string;
        startDate?: string;
        endDate?: string;
    }
) => {
    try {
        const { userId, userType, startDate, endDate, ...rest } = payload;
        const resp: SuccessGenericResponse<GetAllPaymentsReceivedResponse> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/receipts`,
            {
                params: {
                    ...rest,
                    from: startDate,
                    to: endDate,
                    service: DOCUMENT_SERVICE,
                },
            }
        );
        return resp.status ? resp.data : false;
    } catch {
        return false;
    }
};

export const downloadManualPaymentReceiptApi = async (
    payload: UserPayload & { invoiceId: string; paymentId: number }
) => {
    try {
        const { userId, userType, invoiceId, paymentId } = payload;
        const resp: SuccessGenericResponse<{ pdfBuffer: CommonFileBuffer; receiptNo: string }> =
            await ApiClient.post(
                `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}/manual-payment/${paymentId}/receipt/download`
            );
        return resp.status ? resp.data : false;
    } catch {
        return false;
    }
};

export const sendManualPaymentReceiptEmailApi = async (
    payload: UserPayload & { invoiceId: string; paymentId: number }
): Promise<{ success: boolean; message?: string }> => {
    try {
        const { userId, userType, invoiceId, paymentId } = payload;
        const resp: SuccessGenericResponse<{}> = await ApiClient.post(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}/manual-payment/${paymentId}/receipt/email`
        );
        return { success: resp.status === true, message: resp.message };
    } catch (error: any) {
        return { success: false, message: error?.response?.data?.message };
    }
};

export const getNextInvoiceNumberApi = async (payload: UserPayload) => {
    try {
        const { userId, userType } = payload;
        const resp: SuccessGenericResponse<{ nextNumber: string }> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/next-number`
        );
        return resp.status ? resp.data : false;
    } catch {
        return false;
    }
};

// ─── Credit Note APIs ────────────────────────────────────────────────────────

export const getAllCreditNotesApi = async (
    payload: UserPayload & {
        page?: number;
        itemsPerPage?: number;
        searchText?: string;
        startDate?: string;
        endDate?: string;
        status?: string;
        linkedInvoiceId?: string | number;
        // Keep cancelled credit notes in the list (shown with a locked "Cancelled" pill).
        includeCancelled?: boolean;
    }
) => {
    const result = await getAllInvoices({ ...payload, documentType: 'CREDIT_NOTE' } as any);
    if (!result) return false;
    return {
        creditNotes: result.invoiceData.map((inv: any) => {
            const details = inv.creditNoteDetails || {};
            return {
                id: inv.id,
                creditNoteNumber: inv.invoiceNumber,
                prefix: inv.prefix,
                linkedInvoiceId: inv.linkedInvoiceId,
                linkedInvoiceNumber: details.linkedInvoiceNumber || null,
                linkedInvoicePrefix: details.linkedInvoicePrefix || null,
                reason: details.reason || null,
                reasonDetail: details.additionalDetails || null,
                customerName: inv.name,
                customerEmail: inv.email,
                status: inv.status,
                currency: inv.currency || 'INR',
                totalAmount: inv.totalAmount,
                // As-entered amount in the credit note's own currency (INR-converted otherwise).
                originalTotalAmount: inv.originalTotalAmount ?? undefined,
                amountDue: inv.amountDue,
                // Part of the credit owed back to the customer (credit beyond what was still due).
                refundDue: inv.refundDue ?? '0',
                originalRefundDue: inv.originalRefundDue ?? undefined,
                issueDate: inv.invoiceDate,
                dueDate: inv.dueDate,
                createdAt: inv.createdAt,
                items: inv.items,
                cancelReason: inv.cancelReason ?? null,
                cancelledAt: inv.cancelledAt ?? null,
            };
        }),
        recordsTotal: result.recordsTotal,
    };
};

export const getCreditNoteDashboardApi = async (payload: UserPayload) => {
    try {
        const { userId, userType } = payload;
        const resp: SuccessGenericResponse<CreditNoteDashboard> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/credit-notes/dashboard`
        );
        return resp.status ? resp.data : false;
    } catch {
        return false;
    }
};

export const getCreditNoteByIdApi = async (payload: UserPayload & { creditNoteId: string }) =>
    getInvoiceById({ ...payload, invoiceId: payload.creditNoteId });

export const getNextCreditNoteNumberApi = async (payload: UserPayload) => {
    try {
        const { userId, userType } = payload;
        const resp: SuccessGenericResponse<{ nextNumber: string; prefix: string }> =
            await ApiClient.get(
                `${userType}/${userId}/officeAndBusiness/invoicing/v2/credit-notes/next-number`
            );
        return resp.status ? resp.data : false;
    } catch {
        return false;
    }
};

export const createCreditNoteApi = async (payload: UserPayload & CreateCreditNotePayload) => {
    try {
        const { userId, userType, ...body } = payload;
        const resp: SuccessGenericResponse<{ id: string; invoiceNumber: string }> =
            await ApiClient.post(
                `${userType}/${userId}/officeAndBusiness/invoicing/v2/credit-notes`,
                body
            );
        return resp;
    } catch (err) {
        // The server's own error (already shown as a toast by the API client) comes back as is;
        // false only when there was no answer (timeout, network, or a gateway's HTML page).
        const data = (err as { response?: { data?: unknown } })?.response?.data;
        return data && typeof data === 'object' && 'status' in data
            ? (data as SuccessGenericResponse<{ id: string; invoiceNumber: string }>)
            : false;
    }
};

export const sendInvoiceEmailApi = async (
    payload: UserPayload & { invoiceId: string; email?: string; emails?: string[] }
) => {
    try {
        const { userId, userType, invoiceId, email, emails } = payload;
        let body;
        if (emails?.length) body = { emails };
        else if (email) body = { email };
        const resp: SuccessGenericResponse<{}> = await ApiClient.post(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}/send-email`,
            body
        );
        return resp;
    } catch {
        return false;
    }
};

export const getQuotationDashboardApi = async (payload: UserPayload) => {
    try {
        const { userId, userType } = payload;
        const resp: SuccessGenericResponse<{
            totalQuotations: number;
            accepted: number;
            pending: number;
        }> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/quotation/dashboard`,
            { params: { service: DOCUMENT_SERVICE } }
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const getDashboardStats = async (payload: UserPayload) => {
    try {
        const { userId, userType } = payload;
        const resp: SuccessGenericResponse<DashboardStats> = await ApiClient.get(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/dashboard`,
            { params: { service: DOCUMENT_SERVICE } }
        );
        return resp;
    } catch {
        return false;
    }
};

export const markInvoiceAsPaid = async (
    payload: UserPayload & {
        invoiceId: string;
        paymentDate?: string;
        paymentMethod?: string;
        referenceId?: string;
    }
): Promise<boolean> => {
    try {
        const { userId, userType, invoiceId, paymentDate, paymentMethod, referenceId } = payload;
        await ApiClient.patch(
            `${userType}/${userId}/officeAndBusiness/invoicing/v2/${invoiceId}/status`,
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
