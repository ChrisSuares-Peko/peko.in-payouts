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

export interface CreditNoteRow {
    id: string;
    creditNoteNumber: string;
    prefix?: string;
    linkedInvoiceId: string;
    linkedInvoiceNumber?: string;
    linkedInvoicePrefix?: string;
    reason: CreditNoteReason;
    reasonDetail?: string;
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    customerAddress?: string;
    gstNumber?: string;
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
    items?: CreditNoteItem[];
    subtotal?: string;
    tax?: string;
    discount?: string;
    shippingCost?: string;
    notes?: string;
    termsAndConditions?: string;
    createdAt: string;
    cancelReason?: string | null;
    cancelledAt?: string | null;
}

export interface CreditNoteItem {
    name: string;
    hsn?: string;
    quantity: string;
    unit?: string;
    unitPrice: string;
    discount?: string;
    taxRate?: string;
    taxMode?: string;
    netAmount: string;
    itemId?: string;
}

export interface CreditNoteDashboard {
    totalCreditNotes: number;
    totalValue: string;
}

export interface GetAllCreditNotesResponse {
    creditNotes: CreditNoteRow[];
    recordsTotal: number;
}

export interface CreateCreditNotePayload {
    // One per issue attempt from the preview: a retried issue returns the credit note already saved.
    clientRequestId?: string;
    linkedInvoiceId: string;
    reason: CreditNoteReason;
    reasonDetail?: string;
    issueDate: string;
    dueDate?: string;
    currency: string;
    items: CreditNoteItem[];
    subtotal?: number;
    tax?: number;
    discount?: number;
    shippingCost?: number;
    notes?: string;
    termsAndConditions?: string;
}

export interface CreditNoteFormValues {
    linkedInvoiceId: string;
    reason: CreditNoteReason;
    reasonDetail: string;
    issueDate: string;
    dueDate: string;
    currency: string;
    items: CreditNoteItem[];
    subtotal: string;
    tax: string;
    discount: string;
    shippingCost: string;
    notes: string;
    termsAndConditions: string;
    // locked customer fields (read-only)
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    customerAddress: string;
    gstNumber: string;
    invoicePrefix: string;
    invoiceNo: string;
    paymentMode: string;
    amountPaid: string;
}
