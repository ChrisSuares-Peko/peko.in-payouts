export type PhysicalPurchaseState =
    | 'PAYMENT_PENDING'
    | 'ALLOCATED'
    | 'FAILED'
    | 'REFUND_INITIATED'
    | 'REFUNDED'
    | 'REFUND_FAILED';

export type VendorCall = 'NOT_MADE' | 'REJECTED' | 'UNKNOWN' | 'ACCEPTED';

export interface PhysicalPurchaseShipping {
    addressLine1?: string | null;
    addressLine2?: string | null;
    city?: string | null;
    state?: string | null;
    pinCode?: string | null;
    nameOnCard?: string | null;
    fullName?: string | null;
    mobileNumber?: string | null;
}

export interface PhysicalPurchaseRefund {
    // From the gateway's own record on the order.
    status: string | null;
    settled: boolean;
    failed: boolean;
    inFlight: boolean;
    amount?: number | string | null;
    at?: string | null;
    // Added by this screen — the gateway has no field for who asked or why.
    requestedAt?: string;
    requestedByCredentialId?: number | null;
    note?: string | null;
    initiatedStatus?: string | null;
    reference?: string | null;
}

export interface PhysicalPurchaseRow {
    orderId: number;
    paymentRefId: string;
    credentialId: number | null;
    corporateId: number | null;
    corporateName: string | null;
    corporateEmail: string | null;
    transactionDate: string;
    amount: string | number | null;
    baseAmount: string | number | null;
    surcharge: string | number | null;
    paymentMode: string | null;
    paymentStatus: string | null;
    quantity: number | null;
    unitPrice: number | null;
    cardLast4: string | null;
    state: PhysicalPurchaseState;
    allocated: boolean;
    verified: boolean;
    failureReason: string | null;
    failureDetail: string | null;
    vendorCall: VendorCall | null;
    cardIssuanceId: number | null;
    cardStatus: string | null;
    vendorOrderStatus: number | null;
    reconcileOutcome: string | null;
    reconcileAttempts: number;
    reconcileLastError: string | null;
    sourceCardIssuanceId: number | null;
    cardRequestId: number | null;
    shipping: PhysicalPurchaseShipping | null;
    hasShippingAddress: boolean;
    attempts: number;
    lastAttemptAt: string | null;
    refund: PhysicalPurchaseRefund | null;
    legacy: boolean;
    canRetry: boolean;
    canRefund: boolean;
    needsReconcile?: boolean;
    unverified?: boolean;
    blockedReason: string | null;
}

export interface PhysicalPurchasesListPayload {
    page: number;
    itemsPerPage: number;
    state?: PhysicalPurchaseState | '';
    search?: string;
    from?: string;
    to?: string;
}

export interface PhysicalPurchasesListResponse {
    rows: PhysicalPurchaseRow[];
    count: number;
    page: number;
    itemsPerPage: number;
    summary: Partial<Record<PhysicalPurchaseState | 'total', number>>;
}
