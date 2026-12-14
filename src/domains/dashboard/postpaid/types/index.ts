import { FormDefinition, FormStep, UploadedFile } from '@components/molecular/postpaidForm/types';

export type ApplicationStatus =
    | 'draft'
    | 'submitted'
    | 'inReview'
    | 'infoRequested'
    | 'approved'
    | 'rejected';

export type ApplicationStage = 'submitted' | 'review' | 'approval' | 'agreement' | 'active' | null;

export type ApplyStep = FormStep;

export interface ApplicationDocument extends UploadedFile {
    documentType: string;
    uploadedAt: string;
}

export interface InfoRequest {
    id: string;
    documentType: string;
    title: string;
    description: string;
    status: 'requested' | 'received';
    requestedAt?: string;
    receivedAt?: string | null;
}

export interface ApplicationForm extends FormDefinition {
    id: string;
    name: string;
    version: number;
}

export type BillPaymentMethod = 'autopay' | 'bankTransfer';

export interface ApplicationOffer {
    creditLimit: string | number;
    paymentMethod: BillPaymentMethod | null;
    acceptedAt: string | null;
}

export interface PostpaidAccount {
    id: string;
    status: 'active' | 'frozen' | 'suspended' | 'closed';
    creditLimit: string | number;
    autopayEnabled: boolean;
}

export interface PostpaidOffer {
    applicationId: string;
    reference: string;
    creditLimit: string | number;
    paymentDays: number;
    billingDay: number;
    firstBillOn: string;
    retryDays: number[];
    eligibleServices: string[];
    paymentMethods: BillPaymentMethod[];
    fees: { lateFee: string | number; graceDays: number } | null;
    company: string;
    signatory: { name: string; designation: string };
    agreement: { fileName: string; url: string | null };
    paymentMethod: BillPaymentMethod | null;
    acceptedAt: string | null;
}

export interface PostpaidOfferResponse {
    offer: PostpaidOffer;
    account: PostpaidAccount | null;
}

export interface ActivatePayload {
    paymentMethod: BillPaymentMethod;
    agreementAccepted: true;
}

export interface TimelineEntry {
    label: string;
    at: string;
}

export interface PostpaidApplication {
    id: string;
    reference: string;
    status: ApplicationStatus;
    stage: ApplicationStage;
    formId: string;
    formVersion: number;
    answers: Record<string, unknown>;
    documents: ApplicationDocument[];
    remarks: string | null;
    draftSavedAt: string | null;
    submittedAt: string | null;
    timeline: TimelineEntry[];
    requests: InfoRequest[];
    offer: ApplicationOffer | null;
    account: PostpaidAccount | null;
    reapplyFrom: string | null;
    form: ApplicationForm;
}

export interface PostpaidPublicSettings {
    paymentDays: number;
    retryDays: number[];
    eligibleServices: string[];
    paymentMethods?: BillPaymentMethod[];
}

export interface PostpaidFormResponse {
    form: ApplicationForm | null;
    settings: PostpaidPublicSettings | null;
}

export type SaveApplicationOutcome =
    | { ok: true; application: PostpaidApplication }
    | { ok: false; fieldErrors: Record<string, string>; documentErrors: Record<string, string> }
    | false;

export type WalletStatus = 'active' | 'frozen' | 'suspended' | 'closed';

export type TransactionType = 'hold' | 'purchase' | 'refund' | 'repayment' | 'fee' | 'adjustment';

export type TransactionStatus = 'onHold' | 'captured' | 'released' | 'completed';

export type BillStatus = 'open' | 'partiallyPaid' | 'paid' | 'overdue';

export interface PendingPayments {
    count: number;
    amount: string | number;
    billMonth: string | null;
    overSla: boolean;
}

export interface WalletBillSummary {
    id: string;
    billMonth: string;
    totalAmount: string | number;
    paidAmount: string | number;
    dueDate: string;
    status: BillStatus;
}

export interface EligibleService {
    key: string;
    label: string;
}

export interface PostpaidWallet {
    id: string;
    status: WalletStatus;
    frozenReason: string | null;
    currency: string;
    creditLimit: string | number;
    usedAmount: string | number;
    holdAmount: string | number;
    available: string | number;
    unbilledAmount: string | number;
    totalDue: string | number;
    creditBalance: string | number;
    autopayEnabled: boolean;
    paymentMethod: BillPaymentMethod;
    autopayCard: SavedCard | null;
    currentMonth: {
        billMonth: string;
        amount: string | number;
        transactionCount: number;
        periodEnd: string;
        issueDate: string;
        dueDate: string;
    };
    billingDay: number;
    nextBillOn: string;
    overdueBill: WalletBillSummary | null;
    pendingPayments: PendingPayments;
    eligibleServices: EligibleService[];
    activatedAt: string;
}

export interface CreditTransaction {
    id: string;
    type: TransactionType;
    status: TransactionStatus;
    amount: string | number;
    balanceAfter: string | number | null;
    createdAt: string;
    service: string | null;
    serviceLabel: string | null;
    description: string | null;
    referenceId: string;
    billId: string | null;
    billMonth: string | null;
}

export interface TransactionsQuery {
    service?: string;
    from?: string;
    to?: string;
    q?: string;
    page: number;
    itemsPerPage: number;
}

export interface PagedRows<T> {
    count: number;
    rows: T[];
}

export interface SavedCard {
    id: string;
    gateway: string;
    cardBrand: string | null;
    last4: string | null;
    expiryMonth: number | null;
    expiryYear: number | null;
    isDefault: boolean;
    status: 'active' | 'expired' | 'removed';
}

export type PaymentMethod = 'autopay' | 'card' | 'bankTransfer';

export type PaymentStatus = 'initiated' | 'success' | 'failed' | 'refunded';

export interface PostpaidPayment {
    id: string;
    billId: string | null;
    billMonth: string | null;
    amount: string | number;
    receivedAmount: string | number | null;
    valueDate: string | null;
    allocation: Record<string, string | number> | null;
    method: PaymentMethod;
    status: PaymentStatus;
    reference: string | null;
    attemptNo: number;
    failureReason: string | null;
    note: string | null;
    hasProof: boolean;
    paidBy: string | null;
    createdAt: string;
    updatedAt: string;
    slaDueAt: string | null;
    overSla: boolean;
}

export interface SubmitPaymentPayload {
    billMonth?: string;
    amount: number;
    reference: string;
    advance?: boolean;
    note: string;
    proof?: { base64: string; format: string; name: string };
}

export interface MandateStart {
    subscriptionId: string;
    sessionId: string;
    status: string;
}

export interface PostpaidBill {
    id: string | null;
    billMonth: string;
    periodStart: string;
    periodEnd: string;
    totalAmount: string | number;
    paidAmount: string | number;
    creditCarried: string | number;
    amountDue: string | number;
    dueDate: string;
    status: BillStatus;
    paidAt: string | null;
    daysLate: number | null;
    transactionCount: number;
    issued: boolean;
    issueDate?: string;
}

export interface BillSchedule {
    chargeOn: string;
    retries: string[];
    pausesAfter: string;
}

export interface BankAccount {
    accountName: string;
    accountNumber: string;
    ifsc: string;
    bankName: string;
    branch: string;
}

export interface BillDetail extends PostpaidBill {
    transactions: CreditTransaction[];
    autopayEnabled: boolean;
    paymentMethod: BillPaymentMethod;
    autopayCard: SavedCard | null;
    schedule: BillSchedule;
    bankAccount: BankAccount | null;
    totalDue: string | number;
    creditBalance: string | number;
    pendingAmount: string | number;
    payments: PostpaidPayment[];
}

export interface PostpaidStatement {
    bill: PostpaidBill;
    from: { name: string; website: string };
    billedTo: {
        name: string | null;
        accountNumber?: string | null;
        addressLines: string[];
        gstin: string | null;
    };
    summary: {
        newCharges: string | number;
        creditApplied: string | number;
        paymentsReceived: { date: string; amount: string | number }[];
        adjustments: {
            date: string;
            type: TransactionType;
            amount: string | number;
            credit: boolean;
            description: string | null;
        }[];
        totalAmount: string | number;
        paidAmount: string | number;
        amountDue: string | number;
        creditCarried: string | number;
    };
    transactions: CreditTransaction[];
    subtotal: string | number;
    lateFee: string | number;
    totalDue: string | number;
}

export interface BillsListResponse extends PagedRows<PostpaidBill> {
    totalDue: string | number;
}

export interface BillsQuery {
    year?: string;
    q?: string;
    page: number;
    itemsPerPage: number;
}

export interface PrefillSources {
    companyName?: string | null;
    gstNumber?: string | null;
    panNumber?: string | null;
    address?: {
        addressLine1?: string | null;
        addressLine2?: string | null;
        city?: string | null;
        state?: string | null;
        pincode?: string | null;
    } | null;
}

export type EligibilityState =
    | 'notApplied'
    | 'inReview'
    | 'infoNeeded'
    | 'notActivated'
    | 'notAvailable'
    | 'billOverdue'
    | 'notEligible'
    | 'notEnoughCredit'
    | 'notOnPlan'
    | 'available';

export interface ServiceLimitNotice {
    rule: 'perTransaction' | 'perDay' | 'shareOfLimit' | 'newAccount';
    allowed: string | number;
    message: string;
}

export interface PostpaidEligibility {
    state: EligibilityState;
    creditLimit?: string | number;
    available?: string | number;
    paymentMethod?: BillPaymentMethod;
    billSoFar?: string | number;
    billMonth?: string;
    dueDate?: string;
    autopayCard?: SavedCard | null;
    serviceLabel?: string;
    overdueBill?: WalletBillSummary | null;
    requestedItem?: string | null;
    serviceLimit?: ServiceLimitNotice | null;
}

export type PostpaidSummaryState =
    | 'hidden'
    | 'notApplied'
    | 'draft'
    | 'inReview'
    | 'infoNeeded'
    | 'approved'
    | 'active'
    | 'paused';

export interface PostpaidSummaryPromo {
    paymentDays: number;
    paymentMethods: BillPaymentMethod[];
    eligibleServices: string[];
}

export interface PostpaidSummaryApplication {
    id: number;
    reference: string;
    status: Exclude<ApplicationStatus, 'rejected'>;
    stage: ApplicationStage;
    submittedAt: string | null;
    updatedAt: string;
    openRequests: number;
    request: { title: string; description: string } | null;
    nextStep?: ApplyStep | null;
}

export interface PostpaidSummaryBill {
    id: number;
    billMonth: string;
    totalAmount: string;
    paidAmount: string;
    amountDue: string;
    dueDate: string;
    status: Exclude<BillStatus, 'paid'>;
}

export interface PostpaidSummaryAccount {
    id: number;
    status: 'active' | 'frozen';
    frozenReason: 'overdue' | 'manual' | null;
    creditLimit: string;
    available: string;
    onHold: string;
    used: string;
    paymentMethod: BillPaymentMethod;
    mandate: { cardBrand: string | null; last4: string | null } | null;
    hasBills: boolean;
    currentMonth: {
        billMonth: string;
        amount: string;
        transactionCount: number;
        issueDate: string;
        dueDate: string;
    };
    dueBill: PostpaidSummaryBill | null;
    pendingPayment: { id: number; amount: string; createdAt: string } | null;
    eligibleServices: string[];
}

export interface PostpaidSummary {
    state: PostpaidSummaryState;
    promo?: PostpaidSummaryPromo;
    application?: PostpaidSummaryApplication;
    offer?: { creditLimit: string };
    account?: PostpaidSummaryAccount;
}
