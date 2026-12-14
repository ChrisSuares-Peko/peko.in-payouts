import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { getAllDocuments } from './documents';
import { CreditNoteRow, EditableCreditNoteStatus } from '../types/creditNote';

export const getAllCreditNotesApi = async (
    payload: UserPayload & {
        linkedInvoiceId?: string | number;
        // Keep cancelled credit notes in the list (shown with a locked "Cancelled" pill).
        includeCancelled?: boolean;
    }
) => {
    const result = await getAllDocuments({ ...payload, documentType: 'CREDIT_NOTE' } as any);
    if (!result) return false;

    const creditNotes: CreditNoteRow[] = result.invoiceData.map((inv: any) => {
        const details = inv.creditNoteDetails || {};
        return {
            id: inv.id,
            creditNoteNumber: inv.invoiceNumber,
            prefix: inv.prefix,
            linkedInvoiceId: inv.linkedInvoiceId,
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
    });

    return { creditNotes, recordsTotal: result.recordsTotal };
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
