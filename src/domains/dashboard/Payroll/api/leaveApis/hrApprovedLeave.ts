import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { HrScope } from './hrLeaveRequests';

// Payroll → Leave → Leaves: all approved leave (the existing all-leaves / leaves/export
// endpoints, with the new filters), and HR cancel.

export type LeaveWhen = 'all' | 'upcoming' | 'now' | 'taken';

export interface ApprovedLeaveRow {
    id: string;
    employee: {
        id: string;
        name: string;
        email: string | null;
        employeeId: string | null;
        profileImage: string | null;
    };
    typeName: string;
    isUnpaidLeave: boolean;
    start: string;
    end: string;
    days: number;
    halfDaySelection: 'FIRST_HALF' | 'SECOND_HALF' | null;
    lossOfPayDays: number;
    reason: string | null;
    createdAt: string;
    addedBy: 'HR' | 'Employee';
    state: 'upcoming' | 'now' | 'taken';
    canCancel: boolean;
}

export interface ApprovedLeavePage {
    counts: Record<LeaveWhen, number>;
    // The built-in Comp off type (not in the leave type list), for the Leave type filter.
    compOffType?: { id: string; name: string } | null;
    records: ApprovedLeaveRow[];
    total: number;
    page: number;
    limit: number;
}

export interface ApprovedLeaveQuery {
    when: LeaveWhen;
    type: string | null;
    from: string | null;
    to: string | null;
    search: string;
    page: number;
}

const base = ({ userType, userId }: HrScope) => `${userType}/${userId}/payroll/leave-application`;

const paramsOf = (query: Omit<ApprovedLeaveQuery, 'page'>) => {
    const params = new URLSearchParams({ when: query.when });
    if (query.type) params.set('type', query.type);
    if (query.from && query.to) {
        params.set('from', query.from);
        params.set('to', query.to);
    }
    if (query.search.trim()) params.set('search', query.search.trim());
    return params;
};

export const getApprovedLeaves = async (
    scope: HrScope,
    query: ApprovedLeaveQuery
): Promise<ApprovedLeavePage> => {
    const params = paramsOf(query);
    params.set('page', String(query.page));
    params.set('limit', '20');
    const resp: SuccessGenericResponse<ApprovedLeavePage> = await ApiClient.get(
        `${base(scope)}/all-leaves?${params.toString()}`
    );
    return resp.data;
};

/** The filtered table as an .xlsx file (at most 5,000 rows). */
export const exportApprovedLeaves = async (
    scope: HrScope,
    query: Omit<ApprovedLeaveQuery, 'page'>
): Promise<Blob> => {
    const resp: SuccessGenericResponse<{ buffer: { data: number[] }; fileType: string }> =
        await ApiClient.get(`${base(scope)}/leaves/export?${paramsOf(query).toString()}`);
    return new Blob([new Uint8Array(resp.data.buffer.data)], { type: resp.data.fileType });
};

/** HR cancels approved leave: all of it, or from a day on. Returns the server's message. */
export const hrCancelLeaveApi = async (
    scope: HrScope,
    leaveId: string,
    body: { reason: string; cancelFrom: string | null }
): Promise<string> => {
    const resp: SuccessGenericResponse<object> = await ApiClient.post(
        `${base(scope)}/${leaveId}/hr-cancel`,
        body
    );
    return resp.message;
};
