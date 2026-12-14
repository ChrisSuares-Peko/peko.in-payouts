import { SuccessGenericResponse } from '@customtypes/general';
import { DecideBody } from '@src/domains/employee/components/team/useDecisions';
import { ApprovalRow, DecisionResult, LeaveRequestDetail } from '@src/domains/employee/types';
import { ApiClient } from '@src/services/config';

// Payroll → Leave → Requests (Admin / HR): the views, one request in full, decisions and
// reminders — the approval engine's Admin / HR endpoints.

// The store's login id is a number; it only goes into the URL path.
export type HrScope = { userType: string; userId: string | number };
export type HrRequestView = 'waiting' | 'approvers' | 'update' | 'rejected' | 'all';

/** An inbox row plus the department clash chip ("Also off in Sales: Arjun"). */
export type HrRequestRow = ApprovalRow & {
    clash?: { department: string | null; names: string[] } | null;
};

export interface HrRequestsPage {
    views: { key: HrRequestView; label: string; count: number }[];
    view: HrRequestView;
    records: HrRequestRow[];
    total: number;
    page: number;
    limit: number;
}

const base = ({ userType, userId }: HrScope) => `${userType}/${userId}/payroll/leave-application`;
const kindPath = (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF') =>
    ({ LEAVE: 'leave', CHANGE: 'change', COMP_OFF: 'comp-off' })[kind];

export const getHrLeaveRequests = async (
    scope: HrScope,
    view: HrRequestView | null,
    page: number
): Promise<HrRequestsPage> => {
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (view) params.set('view', view);
    const resp: SuccessGenericResponse<HrRequestsPage> = await ApiClient.get(
        `${base(scope)}/requests?${params.toString()}`
    );
    return resp.data;
};

export const getHrLeaveRequest = async (
    scope: HrScope,
    kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF',
    id: string
): Promise<LeaveRequestDetail> => {
    const resp: SuccessGenericResponse<LeaveRequestDetail> = await ApiClient.get(
        `${base(scope)}/requests/${kindPath(kind)}/${id}`
    );
    return resp.data;
};

/** Same body as the ESS approver decide; one request short of balance → 409 needsConfirmation. */
export const decideAsHrApi = async (
    scope: HrScope,
    body: DecideBody
): Promise<{ results: DecisionResult[] }> => {
    const resp: SuccessGenericResponse<{ results: DecisionResult[] }> = await ApiClient.post(
        `${base(scope)}/approvals/decide`,
        {
            ...body,
            action: body.action.toLowerCase(),
        }
    );
    return resp.data;
};

/** Remind the approver it's waiting with (or the employee, when an update was asked for). */
export const remindHrRequestApi = async (
    scope: HrScope,
    kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF',
    id: string
): Promise<string> => {
    const resp: SuccessGenericResponse<object> = await ApiClient.post(
        `${base(scope)}/requests/${kindPath(kind)}/${id}/remind`,
        {}
    );
    return resp.message || 'Reminder sent';
};

/** Opens a request's supporting document (Admin / HR). */
/** Cancel an approved comp off claim (HR), with a reason. → the server's message. */
export const hrCancelCompOffApi = async (
    scope: HrScope,
    id: string,
    reason: string
): Promise<string> => {
    const resp: SuccessGenericResponse<object> = await ApiClient.post(
        `${base(scope)}/requests/comp-off/${id}/hr-cancel`,
        { reason }
    );
    return resp.message || 'Comp off cancelled';
};

export const getHrLeaveDocument = async (
    scope: HrScope,
    kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF',
    id: string
): Promise<Blob> => {
    const blob: Blob = await ApiClient.get(
        `${base(scope)}/requests/${kindPath(kind)}/${id}/document`,
        { responseType: 'blob' }
    );
    return blob;
};
