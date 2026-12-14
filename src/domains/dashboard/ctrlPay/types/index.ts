export type CtrlPayTab =
    | 'dashboard'
    | 'funds'
    | 'users'
    | 'transactions'
    | 'statements'
    | 'settings';

export type TransactionStatus = 'Completed' | 'Pending' | 'Initiated' | 'Failed';

export type TransactionKind = 'Spend' | 'Load';

export interface TransactionMethodOption {
    value: string;
    label: string;
}

export type PillTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface WalletTransaction {
    id: string;
    reference: string;
    status: TransactionStatus;
    kind: TransactionKind;
    methodLabel: string;
    createdAt: string;
    amount: number;
    balanceAfter: number | null;
    counterpartyName: string;
    counterpartyVpa: string;
    upiRrn: string;
    note: string;
}

export interface TransactionQuery {
    from?: string;
    to?: string;
    kind?: TransactionKind;
    method?: string;
    status?: TransactionStatus;
    search?: string;
    page: number;
    pageSize: number;
}

export interface TransactionPage {
    total: number;
    rows: WalletTransaction[];
}

export interface DailyLimit {
    key: 'newPayees' | 'savedPayees';
    label: string;
    amountLeft: number;
    countLeft: number;
    amountCap: number | null;
    countCap: number | null;
}

export interface LastLoad {
    amount: number;
    methodLabel: string;
    createdAt: string;
}

export interface PolicyLimits {
    perTransaction: number | null;
    monthly: number | null;
    monthSpent: number | null;
    noteAbove: number | null;
}

export interface WalletOverview {
    balance: number;
    vpa: string | null;
    liveSince: string | null;
    loadedThisMonth: number | null;
    loadedTotal: number | null;
    loadCount: number | null;
    lastLoad: LastLoad | null;
    whitelistedAccountCount: number | null;
    dailyLimits: DailyLimit[];
    policyLimits: PolicyLimits | null;
}

export interface VirtualAccount {
    accountName: string;
    accountNumber: string;
    ifsc: string;
}

export interface BankAccount {
    accountName: string;
    accountNumber: string;
    ifsc: string;
}

export interface PayeeSpend {
    name: string;
    amount: number;
    percent: number;
}

export interface DashboardSummary {
    spentThisMonth: number;
    spendCount: number;
    topPayees: PayeeSpend[];
}

export interface StatementQuery {
    from: string;
    to: string;
}

export interface Statement {
    from: string;
    to: string;
    openingBalance: number;
    moneyIn: number;
    moneyOut: number;
    closingBalance: number;
    debitCount: number;
    rows: WalletTransaction[];
}

export interface CompanyProfile {
    businessName: string;
    pan: string;
    entityType: string;
    adminName: string;
    adminRole: string;
    email: string;
    mobile: string;
}
