import { AccountsCounts, AccountsTotals } from './accounts';
import { PostpaidApplicationStatus } from './applications';
import { PostpaidApprovalType } from './approvals';
import { BankAccount } from './settings';

export interface OverviewApplicationCounts {
    submitted: number;
    inReview: number;
    waitingForApproval: number;
    infoRequested: number;
    approved: number;
    rejected: number;
    draft: number;
    needingMe: number;
}

export interface OverviewCounts {
    applications: OverviewApplicationCounts;
    approvalsWaitingForMe: number;
    approvalsMine: number;
    approvalsByType: Record<PostpaidApprovalType, number>;
    paymentsToVerify: number;
    paymentsToVerifyAmount: string | number;
    verification: { pending: number; overSla: number; oldestHours: number };
    accounts: AccountsCounts;
}

export interface OverviewBillRun {
    dueToday: number;
    nextSevenDays: number;
    bankTransferAccounts: number;
}

export interface OverviewPortfolio extends AccountsTotals {
    billRun: OverviewBillRun;
}

export interface OverviewSettings {
    paymentDays: number;
    graceDays: number;
    approvalLimit: string | number;
    lateFee: string | number | null;
    bankAccount: BankAccount | null;
}

export interface OverviewPendingChange {
    id: string;
    type: PostpaidApprovalType;
    referenceId: string;
    requestedBy: string;
    requestedByName: string | null;
    createdAt: string;
}

export interface OverviewSetup {
    settings: OverviewSettings | null;
    activeForm: { id: string; name: string; version: number } | null;
    defaultEngine: { id: string; name: string; version: number; hasDraft: boolean } | null;
    pendingChanges: OverviewPendingChange[];
}

export type NextUpKind = 'application' | 'approval' | 'payment';

export interface NextUpEntry {
    kind: NextUpKind;
    id: string;
    title: string;
    subject: string | null;
    since: string | null;
    status?: PostpaidApplicationStatus | string;
    reference?: string;
    type?: PostpaidApprovalType;
    requestedBy?: string;
    requestedByName?: string | null;
}

export interface PostpaidOverview {
    counts: OverviewCounts;
    portfolio: OverviewPortfolio;
    setup: OverviewSetup;
    nextUp: NextUpEntry[];
}

export interface PostpaidNavCounts {
    applications: number;
    approvals: number;
    payments: number;
}
