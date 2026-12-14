export type CtrlPayKybStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'BLOCKED';

export type CtrlPayConnectionStatus = 'CONNECTED' | 'RECONNECT_REQUIRED' | 'DISCONNECTED';

export interface CtrlPayKybRow {
    corporateId: number;
    companyName: string | null;
    contactName: string | null;
    email: string | null;
    mobileNo: string | null;
    accountNumber: string | null;
    ctrlPayEmail: string | null;
    connectionStatus: CtrlPayConnectionStatus;
    applicationStatus: string | null;
    kybStatus: CtrlPayKybStatus;
    kybStatusAt: string | null;
    submittedAt: string | null;
    walletLiveAt: string | null;
    connectedAt: string;
}

export interface CtrlPayKybListPayload {
    page: number;
    itemsPerPage: number;
    searchText: string;
    status: CtrlPayKybStatus | '';
}

export interface CtrlPayKybListResponse {
    recordsTotal: number;
    rows: CtrlPayKybRow[];
}

export type CtrlPayKybSummary = Record<CtrlPayKybStatus, number> & { total: number };
