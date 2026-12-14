export type SubscriptionKind = 'ONE_TIME' | 'MANDATE' | 'ADDON';

export type SubscriptionRow = {
    subscriptionId: number;
    corporateTxnId: string;
    packageId: number;
    packageName: string;
    displayName: string;
    packageType: 'GROUP' | 'INDIVIDUAL';
    billingType: 'MONTHLY' | 'ANNUALLY';
    status: string;
    subscriptionStartDate: string;
    subscriptionEndDate: string | null;
    subscriptionAmountPaid: string;
    amount: number;
    subscriptionKind: SubscriptionKind;
    isRefundable: boolean;
    isRefunded: boolean;
    corporateUserId: number;
    credentialId: number;
    corporateName: string;
    corporateUsername: string;
    vendorSubscriptionId: string | null;
    orderStatus: string | null;
    refundStatus: string | null;
    isRefundFinal: boolean;
};

export type SubscriptionRefundResponse = {
    count: number;
    rows: SubscriptionRow[];
};

export type SubscriptionRefundQuery = {
    searchText: string;
    from?: string;
    to?: string;
    corporateId?: string | number;
    status?: string;
    packageType?: string;
    partnerId?: string;
    itemsPerPage: number;
    page: number;
};

export type SubscriptionRefundPayload = {
    subscriptionId?: number;
    corporateTxnId?: string;
    refundAmount?: string;
    otp?: string;
};

export type UsageRow = {
    service: string;
    accessKey: string;
    maxLimit: number;
    freeBaseLimit?: number;
    addonLimit?: number;
    used: number | null;
    cycleStart?: string | null;
    cycleEnd?: string | null;
};

export type RolePermissionAccessData = {
    view?: boolean;
    write?: boolean;
    update?: boolean;
};
