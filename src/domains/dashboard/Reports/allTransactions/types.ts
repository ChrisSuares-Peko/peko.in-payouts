export type AllTransactionKind = 'SERVICE' | 'SUBSCRIPTION';

export type AllTransactionStatus = 'SUCCESS' | 'FAILED' | 'PENDING' | 'REFUNDED';

export type AllTransactionScope = 'all' | 'service' | 'subscription';

export type AllTransactionExportFormat = 'excel' | 'csv' | 'pdf';

export type AllTransactionDocument = 'invoice' | 'receipt';

export interface AllTransactionEntry {
    id: number;
    corporateTxnId: string;
    transactionDate: string;
    type: AllTransactionKind;
    category: string;
    service: string;
    billingType: string | null;
    accountNo: string | null;
    userName: string | null;
    amount: number;
    paymentMode: string;
    status: AllTransactionStatus | string;
    statusLabel: string;
    hasInvoice: boolean;
    hasReceipt: boolean;
}

export interface AllTransactionsResponse {
    entries: AllTransactionEntry[];
    recordsTotal: number;
    page: number;
    itemsPerPage: number;
}

export interface AllTransactionFilters {
    from: string;
    to: string;
    searchText: string;
    category: string;
    filter: string;
    sort: string;
    sortField: string;
    page: number;
    itemsPerPage: number;
}

export interface AllTransactionQuery {
    from: string;
    to: string;
    searchText?: string;
    type: AllTransactionScope;
    categoryName?: string;
    status?: string;
    sort?: string;
    sortField?: string;
    page?: number;
    itemsPerPage?: number;
}

export interface AllTransactionDocumentResponse {
    pdfBuffer: { data: number[] };
    label?: string;
    additionalInvoices?: Array<{ label: string; pdfBuffer: { data: number[] } }>;
}

export interface AllTransactionDownloading {
    corporateTxnId: string;
    document: AllTransactionDocument;
}
