import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { HrScope } from './hrLeaveRequests';

// Payroll → Leave › Add leave: the existing Add leave endpoint (POST /leave-application/:id),
// and the same endpoint with ?preview=true for the drawer's live check (nothing saved).

export interface HrLeaveOption {
    value: string;
    label: string;
    kind: 'YEARLY' | 'EVENT' | 'UNPAID';
    available?: number | null;
    eventDays?: number | null;
    halfDayAllowed: boolean;
    notAvailable: boolean;
    countIn?: 'WORKING' | 'CALENDAR';
    isMaternity?: boolean;
    eventDateLabel?: string | null;
}

export interface HrLeavePreview {
    options: HrLeaveOption[];
    datesWorkingDays: number | null;
    ok: boolean;
    message: string | null;
    typeName: string | null;
    days: number;
    countIn: 'WORKING' | 'CALENDAR' | null;
    workingDays: number | null;
    sandwichDays: number;
    calendarDays: number | null;
    available: number | null;
    after: number | null;
    negative: boolean;
    event: { entitlement: number; earliest: string | null; latest: string | null } | null;
}

export interface HrLeaveInput {
    typeOfLeave?: string;
    isUnpaidLeave?: boolean;
    start?: string;
    end?: string;
    halfDaySelection?: 'FIRST_HALF' | 'SECOND_HALF';
    eventDate?: string;
    maternityChild?: 'FIRST' | 'SECOND' | 'THIRD_PLUS';
    notes?: string;
    // Optional attachment ({ base64, format, name }), saved encrypted.
    supportingDoc?: { base64: string; format: string; name: string };
}

const url = ({ userType, userId }: HrScope, employeeId: string) =>
    `${userType}/${userId}/payroll/leave-application/${employeeId}`;

export const previewHrLeave = async (
    scope: HrScope,
    employeeId: string,
    input: HrLeaveInput
): Promise<HrLeavePreview> => {
    const resp: SuccessGenericResponse<HrLeavePreview> = await ApiClient.post(
        `${url(scope, employeeId)}?preview=true`,
        input
    );
    return resp.data;
};

export const addHrLeave = async (scope: HrScope, employeeId: string, input: HrLeaveInput) => {
    const resp: SuccessGenericResponse<object> = await ApiClient.post(
        url(scope, employeeId),
        input
    );
    return resp.message;
};
