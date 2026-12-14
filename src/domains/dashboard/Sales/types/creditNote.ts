export type CreditNoteReason =
    | 'GOODS_RETURNED'
    | 'OVERCHARGE'
    | 'SERVICE_CANCELLED'
    | 'DISCOUNT'
    | 'OTHER';

// CANCELLED is final — set through the cancel dialog, never changed back.
export type CreditNoteStatus = 'PENDING' | 'REFUNDED' | 'CANCELLED';
// What the status dropdown can switch between directly (cancelling goes through its dialog).
export type EditableCreditNoteStatus = Exclude<CreditNoteStatus, 'CANCELLED'>;

export interface CreditNoteItem {
    name: string;
    hsn?: string;
    quantity: string;
    unit?: string;
    unitPrice: string;
    discount?: string;
    taxRate?: string;
    netAmount: string;
    itemId?: string;
}

export interface CreditNoteRow {
    id: string;
    creditNoteNumber: string;
    prefix?: string;
    linkedInvoiceId: string;
    reason: CreditNoteReason;
    reasonDetail?: string;
    customerName: string;
    customerEmail?: string;
    status: CreditNoteStatus;
    currency: string;
    totalAmount: string;
    originalTotalAmount?: string;
    amountDue: string;
    originalAmountDue?: string;
    // Part of the credit owed back to the customer; original* in the note's own currency.
    refundDue?: string;
    originalRefundDue?: string;
    issueDate: string;
    dueDate?: string;
    createdAt: string;
    items?: CreditNoteItem[];
    cancelReason?: string | null;
    cancelledAt?: string | null;
}

export const CREDIT_NOTE_REASON_LABELS: Record<string, string> = {
    GOODS_RETURNED: 'Goods Returned',
    OVERCHARGE: 'Overcharge',
    SERVICE_CANCELLED: 'Service Cancelled',
    DISCOUNT: 'Discount Applied',
    OTHER: 'Other',
};
