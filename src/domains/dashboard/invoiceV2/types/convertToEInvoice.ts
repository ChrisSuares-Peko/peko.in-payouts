export interface ConvertToEInvoiceRow {
    id: string;
    invoiceId: string;
    date: string;
    buyerName: string;
    buyerGstin: string;
    amount: string;
    // Same upper-case values the invoice API returns (rendered title-cased in the table).
    status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'CANCELLED' | 'REFUNDED';
}
