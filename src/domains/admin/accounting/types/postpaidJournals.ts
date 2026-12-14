import { Posting } from './posting';

export type PostpaidJournalStatus = 'posted' | 'notPosted' | 'notRecorded';

export type PostpaidPaymentStatus = 'success' | 'refunded';

export interface PostpaidJournalEntryDetail {
    recorded: boolean;
    journalDate: string | null;
    providerJournalId: string | null;
    ledgerAccountName: string | null;
    amount: number | null;
    reason: string | null;
    attemptedAt: string | null;
}

export interface PostpaidJournalEntry {
    paymentId: string;
    reference: string;
    valueDate: string | null;
    amount: number | null;
    bankReference: string | null;
    billMonths?: string[];
    status: PostpaidPaymentStatus;
    subscriber: { credentialId: number; name: string | null; username: string | null } | null;
    receipt: PostpaidJournalEntryDetail | null;
    reversal: PostpaidJournalEntryDetail | null;
    receiptPosting: Posting;
    reversalPosting: Posting | null;
    inBooks: boolean;
}

export interface PostpaidJournalFilters {
    page: number;
    itemsPerPage: number;
    from: string;
    to: string;
    searchText?: string;
    status?: PostpaidJournalStatus;
}

export interface BankPostpaidFilters extends PostpaidJournalFilters {
    bankAccountId?: string;
}

export interface PostpaidJournalsResponse {
    entries: PostpaidJournalEntry[];
    recordsTotal: number;
}

export interface PostpaidJournalRetryResult {
    id: string;
    inProgress: boolean;
    inBooks: boolean;
}
