export type TransactionType = 'DOMESTIC' | 'INTERNATIONAL';

export type DocumentType = 'INVOICE' | 'SALES_ORDER' | 'QUOTATION';

export type InvoiceStatus = 'PAID' | 'PENDING' | 'OVERDUE' | 'PARTIAL' | 'CANCELLED' | 'REFUNDED';
export type SalesOrderStatus = 'COMPLETED' | 'PENDING' | 'CONVERTED';
export type QuotationStatus = 'ACCEPTED' | 'PENDING' | 'REJECTED' | 'CONVERTED' | 'EXPIRED';
export type DocumentStatus = InvoiceStatus | SalesOrderStatus | QuotationStatus;

export const DOC_LABEL: Record<DocumentType, string> = {
    INVOICE: 'Invoice',
    SALES_ORDER: 'Sales Order',
    QUOTATION: 'Quotation',
};

export interface GetAllDocumentsPayload {
    sort?: 'ASC' | 'DESC';
    sortField?: string;
    page?: number;
    itemsPerPage?: number;
    searchText?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
    documentType?: DocumentType;
    customerId?: string | number;
    invoiceType?: TransactionType;
}

export interface DocumentRow {
    id: string;
    prefix: string;
    documentNumber: string;
    name: string;
    phoneNumber: string;
    createdAt: string;
    totalAmount: string;
    currency?: string;
    transactionType: TransactionType;
    status: DocumentStatus;
    documentDate: string;
    dueDate: string;
    amountDue: string;
    documentType: DocumentType;
    amountPaid?: string;
    isCreditNoteCreated?: boolean;
    recurring?: { id: number | null; status: string | null };
    // As-entered figures for a foreign-currency document — totalAmount/amountDue are the
    // INR-equivalent (for internal stats); always display these when present.
    originalTotalAmount?: string;
    originalAmountDue?: string;
    cashSale?: boolean;
    gstNumber?: string;
    eInvoiceId?: number | null;
    // Cancel/restore — set on cancelled invoices (null on ones cancelled before reasons existed).
    cancelReason?: string | null;
    cancelRemark?: string | null;
    cancelledAt?: string | null;
    updatedAt?: string;
}

export type GetAllDocuments = {
    DocumentData: DocumentRow[];
    recordsTotal: number;
};

export type InvoiceStats = {
    totalInvoices: number;
    totalSales: number;
    totalReceived: number;
    outstandingAmount: number;
};

export type SalesOrderStats = {
    totalOrders: number;
    pending: number;
    completed: number;
};

export type QuotationStats = {
    totalQuotations: number;
    accepted: number;
    pending: number;
};

// Backend Types
export interface DocumentRowResponse {
    id: string;
    prefix: string;
    invoiceNumber: string;
    name: string;
    phoneNumber: string;
    createdAt: string;
    totalAmount: string;
    currency?: string;
    invoiceType: TransactionType;
    status: DocumentStatus;
    invoiceDate: string;
    dueDate: string;
    amountDue: string;
    documentType: DocumentType;
    amountPaid?: string;
    isCreditNoteCreated?: boolean;
    recurring?: { id: number | null; status: string | null };
    // As-entered figures for a foreign-currency document — totalAmount/amountDue are the
    // INR-equivalent (for internal stats); always display these when present.
    originalTotalAmount?: string;
    originalAmountDue?: string;
    cashSale?: boolean;
    gstNumber?: string;
    eInvoiceId?: number | null;
    // Cancel/restore — set on cancelled invoices (null on ones cancelled before reasons existed).
    cancelReason?: string | null;
    cancelRemark?: string | null;
    cancelledAt?: string | null;
    updatedAt?: string;
}

export type GetAllDocumentsResponse = {
    invoiceData: DocumentRowResponse[];
    recordsTotal: number;
};
