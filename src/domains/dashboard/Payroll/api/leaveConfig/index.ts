import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

// Payroll settings › Leave Policies › Configuration (company-wide leave rules). The server
// checks every value; its messages are toasted by ApiClient, so these return false on error.

export type LeaveConfig = {
    creditDate: 'START' | 'END' | 'CUSTOM';
    creditDay: number;
    // "HH:mm"
    creditTime: string;
    rounding: 'NONE' | 'HALF' | 'DAY';
    leaveYear: { basis: 'COMPANY' | 'JOINING'; startDay: number; startMonth: number };
    lopRule: 'USED_UP' | 'ANY_TIME';
    // maxDays null = no limit
    negativeBalance: { on: boolean; maxDays: number | null };
    sandwich: {
        on: boolean;
        when: 'ALWAYS' | 'LONGER';
        overDays: number;
        weeklyOffs: boolean;
        holidays: boolean;
    };
    // expiryDays 0 = never expires
    compOff: { on: boolean; expiryDays: number };
};

// The settings that shape a leave year — changes to them take effect from the next leave year.
export type LeaveCycleSettings = Pick<
    LeaveConfig,
    'creditDate' | 'creditDay' | 'creditTime' | 'rounding' | 'leaveYear'
>;

export type LeaveConfigResponse = {
    // HR's latest choices (a leave year / credit date / rounding change may start later).
    config: LeaveConfig;
    savedAt: string | null;
    // A saved change that hasn't started yet: when it starts ("YYYY-MM-DD", or null = each
    // employee's own next leave year) and the settings in force until then.
    pending: { effectiveFrom: string | null; current: LeaveCycleSettings } | null;
    // When a change saved today would start (null = each employee's own next leave year).
    nextLeaveYearStart: string | null;
    // "YYYY-MM-DD", or null when the leave year follows each employee's joining date
    nextRollForward: string | null;
};

const base = ({ userType, userId }: UserPayload) =>
    `${userType}/${userId}/payroll/hr-settings/leave-config`;

export const getLeaveConfig = async (payload: UserPayload) => {
    try {
        const res: SuccessGenericResponse<LeaveConfigResponse> = await ApiClient.get(base(payload));
        return res.data;
    } catch (error) {
        return false;
    }
};

export const saveLeaveConfig = async (
    payload: UserPayload & { config: LeaveConfig; savedAt: string | null }
) => {
    try {
        const res: SuccessGenericResponse<LeaveConfigResponse> = await ApiClient.put(
            base(payload),
            {
                ...payload.config,
                savedAt: payload.savedAt,
            }
        );
        return res.data;
    } catch (error) {
        return false;
    }
};
