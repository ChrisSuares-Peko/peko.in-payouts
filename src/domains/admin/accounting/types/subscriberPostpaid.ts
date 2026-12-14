import { SubscriberLedgerTabFilters } from './subscriberLedger';

export type PostpaidBillStatus = 'open' | 'partiallyPaid' | 'paid' | 'overdue';

export interface PostpaidBillEntry {
    id: string;
    billMonth: string;
    periodStart: string;
    periodEnd: string;
    totalAmount: string;
    paidAmount: string;
    amountDue: string;
    dueDate: string;
    status: PostpaidBillStatus;
    paidAt: string | null;
    daysLate: number | null;
    transactionCount: number;
}

export interface PostpaidBillsResponse {
    entries: PostpaidBillEntry[];
    recordsTotal: number;
    totalDue: string;
    page: number;
    itemsPerPage: number;
}

export interface PostpaidBillLine {
    id: string;
    type: string;
    amount: string;
    createdAt: string;
    serviceLabel: string | null;
    description: string | null;
}

export interface PostpaidBillPayment {
    date: string;
    amount: string;
}

export interface PostpaidBillStatement {
    bill: PostpaidBillEntry;
    summary: {
        newCharges: string;
        creditApplied: string;
        paymentsReceived: PostpaidBillPayment[];
    };
    transactions: PostpaidBillLine[];
    lateFee: string;
    totalDue: string;
}

export interface PostpaidBillResponse {
    statement: PostpaidBillStatement;
}

export type PostpaidListFilters = Pick<
    SubscriberLedgerTabFilters,
    'page' | 'itemsPerPage' | 'from' | 'to' | 'searchText' | 'status'
>;
