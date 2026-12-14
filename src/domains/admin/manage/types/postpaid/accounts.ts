import { PendingApprovalSummary } from './applications';
import { PostpaidPaymentRow } from './payments';

export type PostpaidAccountStatus = 'active' | 'frozen' | 'suspended' | 'closed';

export type AccountsTab = 'all' | 'active' | 'frozen' | 'closed';

export type AccountPaymentMethod = 'autopay' | 'bankTransfer';

export interface AccountCorporate {
    id: string;
    name: string | null;
    contactPersonName: string | null;
    email: string | null;
    mobileNo: string | null;
    username?: string | null;
}

export interface AccountCurrentBill {
    id: string | null;
    billMonth: string;
    issued: boolean;
    status: 'open' | 'partiallyPaid' | 'paid' | 'overdue' | null;
    totalAmount: string | number | null;
    paidAmount: string | number | null;
    amountDue: string | number | null;
    dueDate: string | null;
    issueDate?: string;
    daysLate: number | null;
    spendSoFar: string | number | null;
}

export interface AccountMandate {
    cardBrand: string | null;
    last4: string | null;
    status: string;
}

export interface PostpaidAccountRow {
    id: string;
    corporateId: string;
    corporate: AccountCorporate | null;
    status: PostpaidAccountStatus;
    frozenReason: string | null;
    creditLimit: string | number;
    usedAmount: string | number;
    holdAmount: string | number;
    available: string | number;
    currency: string;
    score: number | null;
    tier: string | null;
    autopayEnabled: boolean;
    paymentMethod: AccountPaymentMethod;
    ruleEngineId: string;
    billingDay: number;
    nextBillOn: string;
    createdAt: string;
    updatedAt: string;
    currentBill: AccountCurrentBill | null;
    mandate: AccountMandate | null;
    pendingApprovalId: string | null;
}

export interface AccountTransaction {
    id: string;
    type: 'hold' | 'purchase' | 'refund' | 'repayment' | 'fee' | 'adjustment';
    status: 'onHold' | 'captured' | 'released' | 'completed';
    amount: string | number;
    balanceAfter: string | number | null;
    createdAt: string;
    service: string | null;
    description: string | null;
    referenceId: string;
    billMonth: string | null;
}

export interface AccountBill {
    id: string;
    billMonth: string;
    periodStart: string;
    periodEnd: string;
    totalAmount: string | number;
    paidAmount: string | number;
    amountDue: string | number;
    dueDate: string;
    status: 'open' | 'partiallyPaid' | 'paid' | 'overdue';
    paidAt: string | null;
    daysLate: number | null;
    transactionCount: number;
}

export interface AccountCard {
    id: string;
    gateway: string;
    cardBrand: string | null;
    last4: string | null;
    isDefault: boolean;
    status: string;
}

export type AccountPayment = Omit<
    PostpaidPaymentRow,
    'creditAccountId' | 'corporateId' | 'corporate' | 'corporateName' | 'bill'
>;

export interface AccountAcceptance {
    acceptedAt: string;
    ip: string | null;
    userAgent: string | null;
    username: string | null;
    agreementUrl: string | null;
    agreementSha256: string | null;
}

export type ReviewOutcome = 'keep' | 'decrease' | 'increase';

export interface AccountReview {
    id: string;
    reviewedAt: string;
    outcome: ReviewOutcome | null;
    reason: string | null;
    fromLimit: string | null;
    toLimit: string | null;
    approvalId: string | null;
}

export interface BehaviourBill {
    id: string;
    billMonth: string;
    status: string;
    totalAmount: string;
    dueDate: string;
    paidAt: string | null;
    daysLate: number | null;
}

export interface AccountBehaviour {
    bills: BehaviourBill[];
    avgDaysLate: number | null;
    overdueCount: number;
    onTimeStreak: number;
    latestReview: AccountReview | null;
}

export interface PostpaidAccountDetail extends PostpaidAccountRow {
    acceptance?: AccountAcceptance | null;
    totalDue: string | number;
    creditBalance: string | number;
    transactions: AccountTransaction[];
    bills: AccountBill[];
    payments: AccountPayment[];
    cards: AccountCard[];
    applicationId: string | null;
    pendingApproval: PendingApprovalSummary | null;
    behaviour?: AccountBehaviour | null;
}

export interface AccountsCounts {
    all: number;
    active: number;
    frozen: number;
    suspended: number;
    closed: number;
    frozenOverdue: number;
    frozenManual: number;
}

export interface AccountsTotals {
    totalLimit: string | number;
    used: string | number;
    onHold: string | number;
}

export interface AccountsListPayload {
    status?: PostpaidAccountStatus | '';
    searchText?: string;
    paymentMethod?: AccountPaymentMethod | '';
    page: number;
    itemsPerPage: number;
}

export interface AccountsListResponse {
    count: number;
    rows: PostpaidAccountRow[];
    counts: AccountsCounts;
    totals: AccountsTotals;
}

export interface LimitChangePayload {
    creditLimit: number;
    remarks: string;
}
