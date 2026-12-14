import { SuccessGenericResponse } from '@customtypes/general';
import { LeaveTypeDetails, LeaveTypeDetailsQuery } from '@src/domains/employee/types';
import { ApiClient } from '@src/services/config';

import { HrScope } from './hrLeaveRequests';

// Payroll → Leave → Balances: the table (and Excel), Adjust balance, one employee's leave,
// and Import opening balances (template, check, import).

export interface BalanceCell {
    available: number;
    allocated: number;
    inRequest: number;
}

export interface BalanceRow {
    employee: {
        id: string;
        name: string;
        employeeId: string | null;
        email: string | null;
        profileImage: string | null;
        department: string | null;
    };
    status: 'ACTIVE' | 'PROBATION';
    types: Record<string, BalanceCell>;
    lateAbsent: { late: number; absent: number; total: number };
    lossOfPay: number;
}

export interface BalancesPage {
    // kind COMP_OFF: the Comp off column (available / earned; not adjustable).
    columns: { id: string; name: string; kind?: 'COMP_OFF' }[];
    departments: { id: string; name: string }[];
    records: BalanceRow[];
    total: number;
    page: number;
    limit: number;
}

export interface BalancesQuery {
    search: string;
    department: string | null;
    status: 'ACTIVE' | 'PROBATION' | null;
    page: number;
}

export interface EmployeeLeave {
    employee: { id: string; name: string; employeeId: string | null };
    types: { id: string; name: string; available: number; allocated: number; kind?: 'COMP_OFF' }[];
    details: LeaveTypeDetails | null;
}

export interface OpeningRow {
    rowNumber: number;
    employeeId: string;
    leaveType: string;
    opening: string;
    asOf: string;
    status: 'READY' | 'PROBLEM';
    problems: string[];
    employeeName: string | null;
    typeName: string | null;
    days: number | null;
    leaveYear: { start: string; end: string } | null;
    replaces: number | null;
}

const base = ({ userType, userId }: HrScope) => `${userType}/${userId}/payroll/leave-application`;

const filters = (query: Omit<BalancesQuery, 'page'>) => {
    const params = new URLSearchParams();
    if (query.search.trim()) params.set('search', query.search.trim());
    if (query.department) params.set('department', query.department);
    if (query.status) params.set('status', query.status);
    return params;
};

export const getLeaveBalances = async (
    scope: HrScope,
    query: BalancesQuery
): Promise<BalancesPage> => {
    const params = filters(query);
    params.set('page', String(query.page));
    params.set('limit', '20');
    const resp: SuccessGenericResponse<BalancesPage> = await ApiClient.get(
        `${base(scope)}/balances?${params.toString()}`
    );
    return resp.data;
};

const xlsx = (data: { buffer: { data: number[] }; fileType?: string }) =>
    new Blob([new Uint8Array(data.buffer.data)], {
        type: data.fileType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

export const exportLeaveBalances = async (
    scope: HrScope,
    query: Omit<BalancesQuery, 'page'>
): Promise<Blob> => {
    const params = filters(query);
    params.set('export', 'true');
    const resp: SuccessGenericResponse<{ buffer: { data: number[] }; fileType: string }> =
        await ApiClient.get(`${base(scope)}/balances?${params.toString()}`);
    return xlsx(resp.data);
};

export const getEmployeeLeave = async (
    scope: HrScope,
    employeeId: string,
    typeId: string | null,
    query: LeaveTypeDetailsQuery
): Promise<EmployeeLeave> => {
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
    const resp: SuccessGenericResponse<EmployeeLeave> = await ApiClient.get(
        `${base(scope)}/balances/${employeeId}/types${typeId ? `/${typeId}` : ''}?${params.toString()}`
    );
    return resp.data;
};

export const adjustLeaveBalanceApi = async (
    scope: HrScope,
    employeeId: string,
    body: { typeId: string; direction: 'ADD' | 'DEDUCT'; days: number; reason: string }
): Promise<string> => {
    const resp: SuccessGenericResponse<object> = await ApiClient.post(
        `${base(scope)}/balances/${employeeId}/adjust`,
        body
    );
    return resp.message;
};

export const getOpeningTemplate = async (scope: HrScope): Promise<Blob> => {
    const resp: SuccessGenericResponse<{ buffer: { data: number[] } }> = await ApiClient.get(
        `${base(scope)}/opening-balances`
    );
    return xlsx(resp.data);
};

/** Checks a file (nothing saved). */
export const reviewOpeningFile = async (scope: HrScope, file: File): Promise<OpeningRow[]> => {
    const formData = new FormData();
    formData.append('file', file, file.name);
    const resp: SuccessGenericResponse<{ rows: OpeningRow[] }> = await ApiClient.post(
        `${base(scope)}/opening-balances?preview=true`,
        formData
    );
    return resp.data.rows;
};

/** Imports the Ready rows (the server checks them again). */
export const importOpeningRows = async (scope: HrScope, rows: OpeningRow[]): Promise<string> => {
    const resp: SuccessGenericResponse<object> = await ApiClient.post(
        `${base(scope)}/opening-balances`,
        { rows }
    );
    return resp.message;
};
