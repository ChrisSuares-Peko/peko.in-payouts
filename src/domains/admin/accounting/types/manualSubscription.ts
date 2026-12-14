export type ManualSubscriptionBillingType = 'MONTHLY' | 'ANNUALLY';

export interface ManualSubscriptionCurrentPlan {
    packageId: number;
    packageName: string | null;
    billingType: ManualSubscriptionBillingType | null;
    subscriptionEndDate: string | null;
    hasMandate: boolean;
}

export interface ManualSubscriptionCustomer {
    credentialId: number;
    name: string | null;
    username: string | null;
    email: string | null;
    partnerId: number | null;
    currentPlan: ManualSubscriptionCurrentPlan | null;
}

export interface ManualSubscriptionPackage {
    id: number;
    packageName: string;
    packageType: 'GROUP' | 'INDIVIDUAL';
    packagePrices: { monthly: string | null; annually: string | null };
    discount: { monthly: string | null; annually: string | null } | null;
    priorityLevel: number | null;
}

export interface ManualSubscriptionCatalogue {
    customer: ManualSubscriptionCustomer;
    packages: ManualSubscriptionPackage[];
}

export interface ManualSubscriptionQuoteParams {
    credentialId: string;
    packageId: string;
    billingType: ManualSubscriptionBillingType;
    quantity: number;
    startDate: string;
}

export interface ManualSubscriptionQuote {
    packageId: number;
    packageName: string;
    billingType: ManualSubscriptionBillingType;
    quantity: number;
    startDate: string;
    endDate: string;
    listPrice: number;
    planDiscount: number;
    taxable: number;
    taxRate: number;
    taxRateType: 'PERCENTAGE' | 'FLAT';
    taxAmount: number;
    total: number;
}

export type ManualSubscriptionQuoteResult =
    | { ok: true; quote: ManualSubscriptionQuote }
    | { ok: false; reason: string | null; refused: boolean };

export interface ManualSubscriptionRecordPayload extends ManualSubscriptionQuoteParams {
    paymentDate: string;
    bankReference?: string;
    totalAmount: number;
    taxableAmount: number;
}

export interface ManualSubscriptionRecorded {
    corporateTxnId: string;
    orderId: number;
    subscriptionId: number;
    subscriptionStartDate: string;
    subscriptionEndDate: string;
    discount: number;
}

export type ManualSubscriptionRecordResult =
    | ({ success: true } & ManualSubscriptionRecorded)
    | { success: false; reason: string | null };
