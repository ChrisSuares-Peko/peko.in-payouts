export type RazorpayAutoPayMethod = 'CARD' | 'UPI';

export type RazorpayPlanPaymentPayload = {
    billingType: string;
    amount: number;
    packageId: number;
    couponCode?: string;
};

export type RazorpayMandateStartResponse = {
    paymentRefId: string;
    keyId: string;
    razorpayOrderId: string;
    customerId: string;
    amount: number;
    currency: string;
    method: RazorpayAutoPayMethod;
    prefill?: { name?: string; email?: string; contact?: string };
};

export type RazorpayAddonPaymentPayload = {
    pgAmount: number;
    addonsAccessKey: string;
    packageId: number;
    quantity: number;
    isDynamicUnitPricing?: boolean;
};

// ONE_TIME covers one-time plans and add-ons (same status endpoints)
export type RazorpayPlanKind = 'AUTO_PAY' | 'ONE_TIME';

export type RazorpayPlanOrderResponse = Omit<RazorpayMandateStartResponse, 'customerId' | 'method'>;

// PROCESSING = paid, being activated; PAID_NOT_ACTIVATED = paid, activation failed (no retry)
export type RazorpayMandateStatus =
    | 'PENDING'
    | 'PROCESSING'
    | 'SUCCESS'
    | 'FAILED'
    | 'PAID_NOT_ACTIVATED';

export type RazorpayMandateStatusResponse = {
    paymentRefId: string;
    status: RazorpayMandateStatus;
    // Auto-renewal signups only
    method?: RazorpayAutoPayMethod;
};
