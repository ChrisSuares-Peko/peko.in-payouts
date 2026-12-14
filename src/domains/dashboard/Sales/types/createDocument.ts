import { DocumentType, TransactionType } from './documents';

type BuyerValues = {
    customerId?: string;
    name: string;
    gstNumber: string;
    address: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
    email: string;
    phoneNumber: string;
    saveCustomer: boolean;
};

type DocumentValues = {
    type: TransactionType;
    documentPrefix: string;
    documentNumber: string;
    currency: string;
    // Manually entered; required only when currency isn't INR. No live FX lookup — the user
    // types the rate they actually billed at (same as Invoicing).
    exchangeRate: string;
    documentDate: string;
    dueDate: string;
    dateOfSupply: string | null;
    isCashSale: boolean;
    // Rule 46(p) / Sec 9(3)-9(4): reverse charge. While on, lines ticked RCM have their GST
    // shown but not charged — the recipient pays it. Needs a category and the buyer's GSTIN.
    isReverseCharge?: boolean;
    reverseChargeCategory?: string;
    // Rule 46(n): state the supply is made to — decides CGST+SGST vs IGST. Defaults to the
    // buyer's (or saved customer's shipping) state; optional on cash sales.
    placeOfSupply?: string;
};

export type ItemValues = {
    name: string;
    hsn: string;
    quantity: string;
    unit: string;
    unitPrice: string;
    discount: string;
    taxRate: string;
    taxMode: 'Exclusive' | 'Inclusive';
    netAmount: string;
    productId?: string;
    itemId?: string;
    // RCM: this line's GST is paid by the recipient (only while the document is reverse charge).
    reverseCharge?: boolean;
};

// Freight line: one unit of OTH at `amount`, no discount, GST on top at one of 0/5/18/40%.
export type FreightValues = {
    description: string;
    sac: string;
    amount: string;
    taxRate: string;
    reverseCharge: boolean;
};

type AdditionalValues = {
    termsAndConditions: string;
    notes: string;
    shippingCost: string;
    // Sec 15: tax the shipping at the item rates (equal split across lines). Off by default.
    isShippingTaxable?: boolean;
    amountPaid: string;
    paymentMode: string;
    signature?: File | null;
    removeSignature?: boolean;
};

export type CreateDocumentFormValues = {
    buyer: BuyerValues;
    document: DocumentValues;
    items: ItemValues[];
    // null / absent = no freight row.
    freight?: FreightValues | null;
    additional: AdditionalValues;
};

export type CustomerOption = {
    id: number;
    name: string;
    gstin?: string;
    primaryAddress: string;
    primaryCity: string;
    primaryState: string;
    primaryPincode: string;
    primaryCountry: string;
    shippingState?: string | null;
    email: string;
    phoneNumber: string;
    currency?: string;
};

// Backend Types
export type CreateDocumentPayload = {
    // One per form visit: a retried save returns the saved document, never a duplicate.
    clientRequestId?: string;

    // buyer
    customerId?: string;
    name: string;
    gstNumber: string;
    address: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
    email: string;
    phoneNumber: string;
    saveCustomer: boolean;

    // invoice
    invoiceType: TransactionType;
    prefix: string;
    invoiceNumber: string;
    currency: string;
    conversionRate?: number;
    invoiceDate: string;
    dueDate: string;
    dateOfSupply: string | null;
    isCashSale: boolean;
    isReverseCharge?: boolean;
    reverseChargeCategory?: string | null;
    placeOfSupply?: string | null;
    // Quotation / sales order this invoice was made from — the server marks it Converted.
    fromQuotationId?: string;
    // Settings' "auto-update number": the server picks the next free number on a clash.
    autoUpdateDocumentNumber: boolean;

    // items
    items: ItemValues[];
    freight?: {
        description: string;
        sac: string;
        amount: number;
        taxRate: number;
        reverseCharge: boolean;
    } | null;

    // additional
    termsAndConditions: string;
    notes: string;
    shippingCost: string;
    isShippingTaxable?: boolean;
    amountPaid: string;
    paymentMode: string;

    documentType?: DocumentType;
    taxType: 'Intra-State' | 'Inter-State' | null;

    // computed
    subtotal: string;
    discount: string;
    tax: string;
    totalAmount: string;
};
