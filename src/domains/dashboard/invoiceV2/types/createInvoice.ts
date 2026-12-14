import { InvoiceType } from './index';

export type BuyerValues = {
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

export type InvoiceValues = {
    type: InvoiceType;
    invoicePrefix: string;
    invoiceNumber: string;
    currency: string;
    // Manually entered; required only when currency isn't INR. No live FX lookup —
    // the user types the rate they actually billed at (matches Peko-AE's pattern).
    exchangeRate: string;
    invoiceDate: string;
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
    // RCM: this line's GST is paid by the recipient (only while the invoice is reverse charge).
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

export type AdditionalValues = {
    termsAndConditions: string;
    notes: string;
    shippingCost: string;
    // Sec 15: tax the shipping at the item rates (equal split across lines). Off by default.
    isShippingTaxable?: boolean;
    amountPaid: string;
    paymentMode: string;
    signature: File | null;
    removeSignature: boolean;
};

export type CreditNoteValues = {
    reason: string;
    reasonDetail: string;
};

export type CreateInvoiceFormValues = {
    buyer: BuyerValues;
    invoice: InvoiceValues;
    items: ItemValues[];
    // null / absent = no freight row.
    freight?: FreightValues | null;
    additional: AdditionalValues;
    creditNote?: CreditNoteValues;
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

export type CreateInvoicePayload = {
    userId: number;
    userType: string;
    // One per form submission: a retried save returns the saved document, never a duplicate.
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
    invoiceType: InvoiceType;
    prefix: string;
    invoiceNumber: string;
    currency: string;
    conversionRate?: number;
    invoiceDate: string;
    dueDate: string;
    dateOfSupply: string | null;

    // items
    items: ItemValues[];

    // additional
    termsAndConditions: string;
    notes: string;
    shippingCost: string;
    amountPaid: string;
    paymentMode: string;

    // computed
    subtotal: string;
    discount: string;
    tax: string;
    totalAmount: string;

    autoUpdateDocumentNumber: boolean;
    taxType: 'Intra-State' | 'Inter-State' | null;
    documentType?: 'INVOICE' | 'QUOTATION';
    isCashSale: boolean;
    isReverseCharge?: boolean;
    reverseChargeCategory?: string | null;
    placeOfSupply?: string | null;
    isShippingTaxable?: boolean;
    freight?: {
        description: string;
        sac: string;
        amount: number;
        taxRate: number;
        reverseCharge: boolean;
    } | null;
};
