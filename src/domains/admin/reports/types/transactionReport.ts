import { OrderDocumentAvailability } from './orderJournal';

export type TransactionInfo = {
    id: number;
    corporateTxnId: string | null;
    transactionDate: string;
    customerName: string;
    service: string;
    serviceCategory: string;
    Amount: string;
    VAT: number | null;
    totalAmount: string;
    paymentGatewayCost: number | null;
    amountReceivable: string;
    partner: string;
    paymentMode: string | null;
    // Instrument used at the gateway (UPI / Credit Card / ...); null for wallet-only orders.
    paymentInstrument: string | null;
    credentialId: number;
    vendorCost: string;
    VATP: string;
    amountSurplus: string;
    partnerShare: string;
    actualEarnings: string;
    documents: OrderDocumentAvailability;
};
export interface transactionResponse {
    recordsTotal: number;
    recordsFiltered?: number;
    data: TransactionInfo[];
}
