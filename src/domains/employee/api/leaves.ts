import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { OnboardingScope } from './onboarding';
import {
    AvailableLeave,
    HolidayDoc,
    LeaveActivityItem,
    LeaveDoc,
    LeaveOverview,
    LeavePreview,
    LeaveRequestDetail,
    LeaveTypeDetails,
    LeaveTypeDetailsQuery,
    CompOffCalendar,
    CompOffDay,
    ApprovalRow,
    DecisionAction,
    DecisionResult,
    MyTeamAccess,
    TeamCalendar,
    HolidayYear,
    MaternityChild,
    MyRequestsFilter,
    MyRequestsPage,
} from '../types';

interface LeaveListQuery {
    from?: string;
    to?: string;
    status?: string;
    page?: number;
    limit?: number;
}

export interface ApplyLeaveBody {
    start: string;
    end: string;
    leaveCount: number;
    typeOfLeave?: string;
    isUnpaidLeave?: boolean;
    halfDaySelection?: 'FIRST_HALF' | 'SECOND_HALF';
    notes?: string;
    // Per-event leave (e.g. Maternity): the event it's for, and which child for Maternity.
    eventDate?: string;
    maternityChild?: MaternityChild;
    // A supporting document picked in the form (read as base64); saved encrypted on the server.
    supportingDoc?: DocumentUpload;
}

/** A file picked in a form, sent as base64. PDF / JPG / PNG up to 5 MB. */
export interface DocumentUpload {
    base64: string;
    format: string;
    name: string;
}

const base = ({ userType, userId }: OnboardingScope) => `${userType}/${userId}/payroll`;

export const getLeaveBalance = async (scope: OnboardingScope): Promise<AvailableLeave[]> => {
    try {
        const resp: SuccessGenericResponse<{ availableLeaves: AvailableLeave[] }> =
            await ApiClient.get(`${base(scope)}/leave-balance`);
        return resp.data.availableLeaves;
    } catch (err) {
        return [];
    }
};

export const getMyLeaves = async (
    scope: OnboardingScope,
    query: LeaveListQuery = {}
): Promise<{ records: LeaveDoc[]; total: number }> => {
    try {
        const params = new URLSearchParams();
        Object.entries(query).forEach(([key, value]) => {
            if (value !== undefined && value !== '') params.append(key, String(value));
        });
        const qs = params.toString() ? `?${params.toString()}` : '';

        const resp: SuccessGenericResponse<{ records: LeaveDoc[]; total: number }> =
            await ApiClient.get(`${base(scope)}/leave-applications${qs}`);
        return resp.data;
    } catch (err) {
        return { records: [], total: 0 };
    }
};

export const applyLeaveApi = async (
    scope: OnboardingScope,
    body: ApplyLeaveBody
): Promise<LeaveDoc> => {
    const resp: SuccessGenericResponse<LeaveDoc> = await ApiClient.post(
        `${base(scope)}/leave-applications`,
        body
    );
    return resp.data;
};

export const cancelLeaveApi = async (
    scope: OnboardingScope,
    leaveId: string
): Promise<LeaveDoc> => {
    const resp: SuccessGenericResponse<LeaveDoc> = await ApiClient.patch(
        `${base(scope)}/leave-applications/${leaveId}/cancel`
    );
    return resp.data;
};

interface HolidayListQuery {
    start?: string;
    end?: string;
    category?: string;
    page?: number;
    limit?: number;
}

export const getHolidays = async (
    scope: OnboardingScope,
    query: HolidayListQuery = {}
): Promise<{ holidays: HolidayDoc[]; total: number }> => {
    try {
        const params = new URLSearchParams();
        Object.entries(query).forEach(([key, value]) => {
            if (value !== undefined && value !== '') params.append(key, String(value));
        });
        const qs = params.toString() ? `?${params.toString()}` : '';

        const resp: SuccessGenericResponse<{ holidays: HolidayDoc[]; total: number }> =
            await ApiClient.get(`${base(scope)}/holidays${qs}`);
        return resp.data;
    } catch (err) {
        return { holidays: [], total: 0 };
    }
};

// ESS → Leave → Overview: balances, per-event types, upcoming leave, next holiday, banners.
export const getLeaveOverview = async (scope: OnboardingScope): Promise<LeaveOverview> => {
    const resp: SuccessGenericResponse<LeaveOverview> = await ApiClient.get(
        `${base(scope)}/leave-overview`
    );
    return resp.data;
};

// The last changes to the employee's leave, newest first.
export const getLeaveActivity = async (
    scope: OnboardingScope,
    limit = 10
): Promise<LeaveActivityItem[]> => {
    const resp: SuccessGenericResponse<LeaveActivityItem[]> = await ApiClient.get(
        `${base(scope)}/leave-activity?limit=${limit}`
    );
    return resp.data;
};

// The Apply / Request LOP form's live check: days, balance after, refusal, approvers. Saves nothing.
export const previewLeaveApi = async (
    scope: OnboardingScope,
    body: Omit<ApplyLeaveBody, 'leaveCount' | 'notes'> & { ignoreLeaveId?: string }
): Promise<LeavePreview> => {
    const resp: SuccessGenericResponse<LeavePreview> = await ApiClient.post(
        `${base(scope)}/leave-preview`,
        body
    );
    return resp.data;
};

// ESS → Leave → My requests: leave and loss of pay requests plus cancellation / change
// requests, with the count for each filter.
export const getMyRequests = async (
    scope: OnboardingScope,
    query: { filter: MyRequestsFilter; page: number; limit: number }
): Promise<MyRequestsPage> => {
    const resp: SuccessGenericResponse<MyRequestsPage> = await ApiClient.get(
        `${base(scope)}/leave-applications?filter=${query.filter}&page=${query.page}&limit=${query.limit}`
    );
    return resp.data;
};

// One request in full (details, approval chain, history). kind: LEAVE | CHANGE.
export const getMyRequest = async (
    scope: OnboardingScope,
    kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF',
    id: string
): Promise<LeaveRequestDetail> => {
    const path = {
        LEAVE: 'leave-applications',
        CHANGE: 'leave-change-requests',
        COMP_OFF: 'comp-off-claims',
    }[kind];
    const resp: SuccessGenericResponse<LeaveRequestDetail> = await ApiClient.get(
        `${base(scope)}/${path}/${id}`
    );
    return resp.data;
};

// Edit a waiting request, or resubmit one sent back for an update (starts again at Level 1).
export const editLeaveApi = async (
    scope: OnboardingScope,
    leaveId: string,
    body: ApplyLeaveBody
) => {
    const resp: SuccessGenericResponse<LeaveDoc> = await ApiClient.patch(
        `${base(scope)}/leave-applications/${leaveId}`,
        body
    );
    return resp.data;
};

export const withdrawLeaveApi = async (scope: OnboardingScope, leaveId: string) => {
    await ApiClient.patch(`${base(scope)}/leave-applications/${leaveId}/withdraw`, {});
};

// Ask to cancel approved leave — the whole leave, or from `cancelFrom` on.
export const requestCancelApi = async (
    scope: OnboardingScope,
    leaveId: string,
    body: { cancelFrom?: string; reason: string }
) => {
    await ApiClient.post(`${base(scope)}/leave-applications/${leaveId}/cancel-request`, body);
};

/** The Cancel form's live check (nothing saved): days going back, or why it can't be cancelled. */
export const previewCancelApi = async (
    scope: OnboardingScope,
    leaveId: string,
    cancelFrom: string | null
): Promise<{ ok: boolean; problem: string | null; from: string; days: number }> => {
    const resp: SuccessGenericResponse<{
        ok: boolean;
        problem: string | null;
        from: string;
        days: number;
    }> = await ApiClient.post(
        `${base(scope)}/leave-applications/${leaveId}/cancel-request?preview=true`,
        { cancelFrom: cancelFrom || undefined }
    );
    return resp.data;
};

// Ask to change approved leave (type, dates, half days); the original stays until approved.
export const requestChangeApi = async (
    scope: OnboardingScope,
    leaveId: string,
    body: Omit<ApplyLeaveBody, 'leaveCount' | 'notes'> & { reason: string }
) => {
    await ApiClient.post(`${base(scope)}/leave-applications/${leaveId}/change-request`, body);
};

export const withdrawChangeApi = async (scope: OnboardingScope, requestId: string) => {
    await ApiClient.patch(`${base(scope)}/leave-change-requests/${requestId}/withdraw`, {});
};

// A cancellation sent back for an update ("Ask for update"): a new reason, sent again.
export const resubmitCancelApi = async (
    scope: OnboardingScope,
    requestId: string,
    body: { reason: string }
) => {
    await ApiClient.patch(`${base(scope)}/leave-change-requests/${requestId}`, body);
};

/** The live check for a sent-back cancellation (nothing saved). */
export const previewResubmitCancelApi = async (
    scope: OnboardingScope,
    requestId: string
): Promise<{ ok: boolean; problem: string | null; from: string; days: number }> => {
    const resp: SuccessGenericResponse<{
        ok: boolean;
        problem: string | null;
        from: string;
        days: number;
    }> = await ApiClient.patch(
        `${base(scope)}/leave-change-requests/${requestId}?preview=true`,
        {}
    );
    return resp.data;
};

// A change sent back for an update: the new version of the leave as edited now, sent again.
export const resubmitChangeApi = async (
    scope: OnboardingScope,
    requestId: string,
    body: Omit<ApplyLeaveBody, 'leaveCount' | 'notes'> & { reason: string }
) => {
    await ApiClient.patch(`${base(scope)}/leave-change-requests/${requestId}`, body);
};

// ESS → Leave → Public holidays: a calendar year, one row per day, with weekly offs and counts.
export const getHolidayYear = async (
    scope: OnboardingScope,
    year: number
): Promise<HolidayYear> => {
    const resp: SuccessGenericResponse<HolidayYear> = await ApiClient.get(
        `${base(scope)}/holidays?year=${year}`
    );
    return resp.data;
};

/** Leave type details: cards + summary (this leave year) and one page of the log. */
export const getLeaveTypeDetails = async (
    scope: OnboardingScope,
    typeId: string,
    query: LeaveTypeDetailsQuery
): Promise<LeaveTypeDetails> => {
    const params = new URLSearchParams({
        show: query.show,
        status: query.status,
        page: String(query.page),
        limit: '10',
    });
    if (query.from && query.to) {
        params.set('from', query.from);
        params.set('to', query.to);
    }
    const resp: SuccessGenericResponse<LeaveTypeDetails> = await ApiClient.get(
        `${base(scope)}/leave-types/${encodeURIComponent(typeId)}/details?${params.toString()}`
    );
    return resp.data;
};

// ---------------------------------------------------------------------------------------
// ESS → My team (approvers)

/** Whether My team shows for this employee, and how many requests wait for them. */
export const getMyTeamAccess = async (scope: OnboardingScope): Promise<MyTeamAccess> => {
    const resp: SuccessGenericResponse<MyTeamAccess> = await ApiClient.get(
        `${base(scope)}/my-team/access`
    );
    return resp.data;
};

/** Requests waiting for this approver, newest first, with the balance line. */
export const getMyApprovals = async (scope: OnboardingScope): Promise<ApprovalRow[]> => {
    const resp: SuccessGenericResponse<ApprovalRow[]> = await ApiClient.get(
        `${base(scope)}/leave-approvals`
    );
    return resp.data;
};

/** One request as its approver sees it (details, balance, chain, history, canDecide). */
export const getApprovalRequest = async (
    scope: OnboardingScope,
    kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF',
    id: string
): Promise<LeaveRequestDetail> => {
    const resp: SuccessGenericResponse<LeaveRequestDetail> = await ApiClient.get(
        `${base(scope)}/leave-approvals/${{ LEAVE: 'leave', CHANGE: 'change', COMP_OFF: 'comp-off' }[kind]}/${id}`
    );
    return resp.data;
};

/**
 * Approve / reject / ask for update. Several items only for approving. One item short of
 * balance → the API answers 409 with data.needsConfirmation (resend with confirmShort).
 */
export const decideApprovalsApi = async (
    scope: OnboardingScope,
    body: {
        items: { kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF'; id: string }[];
        action: DecisionAction;
        comment?: string;
        confirmShort?: boolean;
    }
): Promise<{ results: DecisionResult[] }> => {
    const resp: SuccessGenericResponse<{ results: DecisionResult[] }> = await ApiClient.post(
        `${base(scope)}/leave-approvals/decide`,
        { ...body, action: body.action.toLowerCase() }
    );
    return resp.data;
};

/** The team leave calendar for a month ('YYYY-MM'), with the requests waiting for this person. */
export const getTeamLeaveCalendar = async (
    scope: OnboardingScope,
    month: string
): Promise<TeamCalendar> => {
    const resp: SuccessGenericResponse<TeamCalendar> = await ApiClient.get(
        `${base(scope)}/my-team/leave-calendar?month=${month}`
    );
    return resp.data;
};

/** Opens a request's supporting document (the employee's own, or as an approver). */
export const getLeaveDocument = async (
    scope: OnboardingScope,
    kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF',
    id: string
): Promise<Blob> => {
    const blob: Blob = await ApiClient.get(
        `${base(scope)}/leave-documents/${{ LEAVE: 'leave', CHANGE: 'change', COMP_OFF: 'comp-off' }[kind]}/${id}`,
        {
            responseType: 'blob',
        }
    );
    return blob;
};

// ---------------------------------------------------------------------------------------
// ESS → Leave › Request comp off

/** The claim calendar for a month: which days can be picked / claimed, and why not. */
export const getCompOffCalendar = async (
    scope: OnboardingScope,
    month: string,
    excludeClaimId?: string | null
): Promise<CompOffCalendar> => {
    const params = new URLSearchParams({ month });
    if (excludeClaimId) params.set('exclude', excludeClaimId);
    const resp: SuccessGenericResponse<CompOffCalendar> = await ApiClient.get(
        `${base(scope)}/comp-off/calendar?${params.toString()}`
    );
    return resp.data;
};

/** The live check of a picked day (hours, comp off earned, or why it can't be claimed). */
export const previewCompOffApi = async (
    scope: OnboardingScope,
    date: string,
    excludeClaimId?: string | null
): Promise<CompOffDay> => {
    const resp: SuccessGenericResponse<CompOffDay> = await ApiClient.post(
        `${base(scope)}/comp-off-claims?preview=true`,
        {
            date,
            excludeClaimId: excludeClaimId || undefined,
        }
    );
    return resp.data;
};

export const claimCompOffApi = async (
    scope: OnboardingScope,
    body: { date: string; reason: string }
) => {
    await ApiClient.post(`${base(scope)}/comp-off-claims`, body);
};

/** Change the day and / or reason of a waiting (or sent-back) claim and send it again. */
export const resubmitCompOffApi = async (
    scope: OnboardingScope,
    claimId: string,
    body: { date: string; reason: string }
) => {
    await ApiClient.patch(`${base(scope)}/comp-off-claims/${claimId}`, body);
};

export const withdrawCompOffApi = async (scope: OnboardingScope, claimId: string) => {
    await ApiClient.patch(`${base(scope)}/comp-off-claims/${claimId}/withdraw`, {});
};
