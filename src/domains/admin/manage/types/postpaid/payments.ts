export type PostpaidPaymentMethod = 'autopay' | 'card' | 'bankTransfer';

export type PostpaidPaymentStatus = 'initiated' | 'success' | 'failed' | 'refunded';

export type PaymentsTab = 'toVerify' | 'verified' | 'rejected' | 'autopay' | 'all';

export type PaymentApprovalType = 'paymentVerification' | 'paymentReversal';

export interface PaymentCorporate {
    id: string;
    name: string | null;
    email: string | null;
    username?: string | null;
}

export interface PaymentBillSummary {
    id: string;
    billMonth: string;
    totalAmount: string | number;
    paidAmount: string | number;
    amountDue: string | number;
    dueDate: string;
    status: 'open' | 'partiallyPaid' | 'paid' | 'overdue';
    daysLate: number | null;
}

export interface PostpaidPaymentRow {
    id: string;
    billId: string | null;
    billMonth: string | null;
    amount: string | number;
    method: PostpaidPaymentMethod;
    status: PostpaidPaymentStatus;
    reference: string | null;
    attemptNo: number;
    failureReason: string | null;
    note: string | null;
    hasProof: boolean;
    paidBy: string | null;
    createdAt: string;
    updatedAt: string;
    receivedAmount: string | number | null;
    valueDate: string | null;
    allocation: Record<string, string | number> | null;
    slaDueAt: string | null;
    overSla: boolean;
    pendingApprovalId?: string | null;
    pendingApprovalType?: PaymentApprovalType | null;
    creditAccountId: string;
    corporateId: string | null;
    corporate: PaymentCorporate | null;
    corporateName: string | null;
    bill: PaymentBillSummary | null;
}

export interface PostpaidPaymentDetail extends PostpaidPaymentRow {
    pendingApprovalBy?: number | null;
    approvalLimit?: string | number | null;
    account: {
        id: string;
        status: string;
        creditLimit: string | number;
        usedAmount: string | number;
        frozenReason: string | null;
        overdueBills: number;
    } | null;
}

export interface PaymentsCounts {
    toVerify: number;
    verified: number;
    rejected: number;
    autopay: number;
    all: number;
}

export interface PaymentsListPayload {
    status?: PostpaidPaymentStatus | '';
    method?: PostpaidPaymentMethod | '';
    searchText?: string;
    page: number;
    itemsPerPage: number;
}

export interface PaymentsListResponse {
    count: number;
    rows: PostpaidPaymentRow[];
    counts: PaymentsCounts;
}

export interface VerifyPaymentPayload {
    receivedAmount: number;
    valueDate: string;
    remarks: string;
}

export interface RecordPaymentPayload extends VerifyPaymentPayload {
    corporateId: number;
    reference: string;
}

export interface PaymentActionResult {
    payment: PostpaidPaymentRow;
    pendingApproval?: boolean;
    approval?: { id: string; type: PaymentApprovalType; status: string } | null;
    duplicate?: boolean;
}

export interface ProofFile {
    buffer: { data: number[] };
    type: string;
}
