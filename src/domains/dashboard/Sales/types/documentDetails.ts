import { DocumentStatus, DocumentType, TransactionType } from './documents';

export interface InfoRow {
    label: string;
    value?: string;
    isBadge?: boolean;
    isMultiline?: boolean;
}

export type DomesticPaymentKey = 'payment-link' | 'upi' | 'bank' | 'enach';
export type InternationalPaymentKey = 'virtual-iban' | 'currency-account';
export type CollectPaymentKey = DomesticPaymentKey | InternationalPaymentKey;

export interface PaymentMethod {
    key: CollectPaymentKey;
    label: string;
    iconBg: string;
    icon: string;
    disabled?: boolean;
}

// Fields the shared invoicing/v2 by-id endpoint returns on top of the core document — the same
// ones Invoicing reads (cash sale, foreign currency, reverse charge, freight, cancel details …).
interface DocumentExtras {
    conversionRate?: number;
    dateOfSupply?: string;
    createdAt?: string;
    updatedAt?: string;
    cashSale?: boolean;
    reverseCharge?: boolean;
    // Set on documents with per-line reverse charge; null on older ones (declaration only).
    reverseChargeCategory?: string | null;
    reverseChargeTax?: string | number;
    // Freight line — null when none.
    freight?: {
        description: string;
        sac: string;
        amount: number | string;
        taxRate: number | string;
        reverseCharge?: boolean;
    } | null;
    placeOfSupply?: string | null;
    shippingTaxable?: boolean;
    // As-entered figures for a foreign-currency document — the plain fields are the
    // INR-equivalent (for internal stats); always display these when present.
    originalSubtotal?: string;
    originalDiscount?: string;
    originalTax?: string;
    originalTotalAmount?: string;
    originalAmountPaid?: string;
    originalAmountDue?: string;
    documentType?: DocumentType | 'CREDIT_NOTE';
    isCreditNoteCreated?: boolean;
    cancelReason?: string | null;
    cancelRemark?: string | null;
    cancelledAt?: string | null;
}

export type DocumentItem = {
    name: string;
    hsn: string;
    quantity: string;
    unit: string;
    unitPrice: string;
    // As-entered figures for a foreign-currency document (unitPrice/netAmount are INR).
    originalUnitPrice?: string;
    discount: string;
    taxRate: string;
    taxMode?: 'Exclusive' | 'Inclusive';
    netAmount: string;
    originalNetAmount?: string;
    productId?: string;
    itemId?: string;
    reverseCharge?: boolean;
};

export interface GetDocumentById extends DocumentExtras {
    id: string;
    transactionType: TransactionType;
    prefix: string;
    documentNumber: string;
    currency: string;
    documentDate: string;
    dueDate: string;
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
    // items
    items: DocumentItem[];
    // additional
    termsAndConditions: string;
    notes: string;
    shippingCost: string;
    amountPaid: string;
    paymentMode: string;

    subtotal: string;
    discount: string;
    tax: string;
    totalAmount: string;
    amountDue: string;
    status: DocumentStatus;
    paymentDate?: string;
    // HTML render of the document, returned by the shared invoicing/v2
    // by-id endpoint alongside the structured fields above.
    invoiceHtml?: string;
}

// Backend Types
export interface GetDocumentByIdResponse extends DocumentExtras {
    id: string;
    invoiceType: TransactionType;
    prefix: string;
    invoiceNumber: string;
    currency: string;
    invoiceDate: string;
    dueDate: string;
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
    // items
    items: DocumentItem[];
    // additional
    termsAndConditions: string;
    notes: string;
    shippingCost: string;
    amountPaid: string;
    paymentMode: string;

    subtotal: string;
    discount: string;
    tax: string;
    totalAmount: string;
    amountDue: string;
    status: DocumentStatus;
    paymentDate?: string;
    invoiceHtml?: string;
}
