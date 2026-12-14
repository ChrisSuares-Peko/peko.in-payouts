export type BillPaymentMethod = 'autopay' | 'bankTransfer';

export interface BankAccount {
    accountName: string;
    accountNumber: string;
    ifsc: string;
    bankName: string;
    branch: string;
    ledgerAccountId?: string | null;
    ledgerAccountName?: string | null;
}

export interface LedgerAccountChoice {
    id: string;
    name: string;
}

export interface ServiceLimitRule {
    perTransaction?: string | number | null;
    perDay?: string | number | null;
    shareOfLimit?: number | null;
}

export interface NewAccountRamp {
    days: number;
    shareOfLimit: number;
}

export interface ServiceLimits {
    services: Record<string, ServiceLimitRule>;
    newAccount: NewAccountRamp | null;
}

export interface ServiceLimitFormRow {
    service: string;
    perTransaction: string;
    perDay: string;
    shareOfLimit: string;
}

export interface PostpaidSettings {
    id: string;
    tenantId: string;
    paymentDays: number;
    graceDays: number;
    retryDays: number[];
    eligibleServices: string[];
    approvalLimit: string | number;
    lateFee: string | number | null;
    paymentMethods: BillPaymentMethod[] | null;
    bankAccount: BankAccount | null;
    serviceLimits?: ServiceLimits | null;
    createdAt: string;
    updatedAt: string;
}

export interface PostpaidSettingsResponse {
    settings: PostpaidSettings | null;
    pendingApprovalId: string | null;
}

export interface PostpaidSettingsFormValues {
    paymentDays: string;
    graceDays: string;
    retryDays: string[];
    eligibleServices: string[];
    approvalLimit: string;
    lateFee: string;
    paymentMethods: string[];
    bankAccountName: string;
    bankAccountNumber: string;
    bankIfsc: string;
    bankName: string;
    bankBranch: string;
    bankLedgerAccount: LedgerAccountChoice | null;
    serviceLimits: ServiceLimitFormRow[];
    newAccountDays: string;
    newAccountShare: string;
}

export interface PostpaidSettingsUpdatePayload {
    paymentDays: number;
    graceDays: number;
    retryDays: number[];
    eligibleServices: string[];
    approvalLimit: number;
    lateFee: number | null;
    paymentMethods: BillPaymentMethod[];
    bankAccount: BankAccount | null;
    serviceLimits: ServiceLimits;
}

export interface PostpaidSettingsUpdateResponse {
    approvalId: string;
    status: 'pending';
}
