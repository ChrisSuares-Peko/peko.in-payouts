export type BillKind = 'invoice' | 'platformFeeInvoice';

export type BillDocument = 'fullInvoice' | 'pekoInvoice';

export type BillExportFormat = 'excel' | 'csv' | 'pdf';

export interface BillEntry {
    id: string;
    orderId: number;
    corporateTxnId: string;
    transactionDate: string;
    service: string | null;
    document: BillDocument;
    kind: BillKind;
    label: string;
    documentNumber: string | null;
    issuedDate: string | null;
    taxable: number | null;
    gst: number | null;
    total: number | null;
}

export interface BillsResponse {
    entries: BillEntry[];
    recordsTotal: number;
    page: number;
    itemsPerPage: number;
}

export interface BillFilters {
    from: string;
    to: string;
    searchText: string;
    page: number;
    itemsPerPage: number;
}

export interface BillPdfResponse {
    pdfBuffer: { data: number[] };
    label: string;
}
