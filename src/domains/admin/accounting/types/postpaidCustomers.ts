export type PostpaidAccountStatus = 'active' | 'frozen' | 'suspended' | 'closed';

export type PostpaidSettledFilter = 'settled' | 'outstanding';

export interface PostpaidCustomerRow {
    corporateId: number;
    credentialId: number | null;
    name: string | null;
    username: string | null;
    status: PostpaidAccountStatus;
    creditLimit: number;
    available: number;
    closedCount: number;
    settledAmount: number;
    billedUnpaid: number;
    unbilledSpend: number;
    advanceCredit: number;
    outstanding: number;
    activatedAt: string | null;
    nextBillOn: string | null;
}

export interface PostpaidCustomerTotals {
    outstanding: number;
    billedUnpaid: number;
    unbilledSpend: number;
}

export interface PostpaidCustomerFilters {
    page: number;
    itemsPerPage: number;
    from: string;
    to: string;
    searchText?: string;
    status?: PostpaidAccountStatus;
    settled?: PostpaidSettledFilter;
    partnerId?: string | number;
}

export interface PostpaidCustomersResponse {
    entries: PostpaidCustomerRow[];
    recordsTotal: number;
    totals: PostpaidCustomerTotals;
}
