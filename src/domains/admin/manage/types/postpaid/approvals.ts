export type PostpaidApprovalStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export type ApprovalsListFilter = PostpaidApprovalStatus | 'decided';

export type ApprovalsTab = 'waitingForMe' | 'mine' | 'decided' | 'all';

export type PostpaidApprovalType =
    | 'application'
    | 'limitChange'
    | 'ruleEngine'
    | 'onboardingForm'
    | 'settings'
    | 'paymentVerification'
    | 'paymentReversal';

export type ApprovalDecision = 'approve' | 'reject';

export interface PostpaidApprovalRow {
    id: string;
    type: PostpaidApprovalType;
    referenceId: string;
    payload: Record<string, unknown> | null;
    amount: string | null;
    level: number;
    status: PostpaidApprovalStatus;
    requestedBy: string;
    requestedByName?: string | null;
    approvedBy: string | null;
    approvedByName?: string | null;
    comments: string | null;
    decidedAt: string | null;
    createdAt: string;
    updatedAt?: string;
}

export interface ApprovalsCounts {
    waitingForMe: number;
    mine: number;
    decided: number;
    all: number;
}

export interface PostpaidApprovalsListPayload {
    status?: ApprovalsListFilter | '';
    type?: PostpaidApprovalType | '';
    mine?: boolean;
    page: number;
    itemsPerPage: number;
}

export interface PostpaidApprovalsListResponse {
    count: number;
    rows: PostpaidApprovalRow[];
    counts: ApprovalsCounts | null;
}

export interface ApprovalDecisionResponse {
    approvalId: string;
    status: 'approved' | 'rejected';
    applied?: Record<string, unknown>;
}

export interface ApprovalCancelResponse {
    approvalId: string;
    status: 'cancelled';
}
