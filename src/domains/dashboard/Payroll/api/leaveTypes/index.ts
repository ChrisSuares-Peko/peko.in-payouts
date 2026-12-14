import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

// Payroll settings › Leave Policies (leave types). The server checks every rule and its
// error messages are shown as they are (ApiClient toasts them), so these return false on error.

export type LeaveKind = 'YEARLY' | 'EVENT';
export type CountIn = 'WORKING' | 'CALENDAR';
export type ApplicableGender = 'ALL' | 'FEMALE' | 'MALE';
export type CreditMethod = 'ALL_AT_ONCE' | 'MONTHLY' | 'DAILY';
export type ProbationCredit = 'NONE' | CreditMethod;
export type YearEndRule = 'LAPSE' | 'ENCASH' | 'CARRY_FORWARD';
export type CarryForwardExcess = 'LAPSE' | 'ENCASH';
export type OnLeaving = 'ENCASH' | 'BRING_FORWARD' | 'LAPSE';
export type EventTrigger =
    | 'BIRTH_OR_ADOPTION'
    | 'BIRTH'
    | 'ADOPTION'
    | 'LOSS'
    | 'PROCEDURE'
    | 'OTHER';
export type EventDaysUnit = 'DAYS' | 'WEEKS';

export type MaternityRules = {
    firstChildDays: number;
    secondChildDays: number;
    thirdChildDays: number;
    weeksBefore: number;
    weeksAfter: number;
};

// What HR edits in the drawer.
export type LeaveTypeInput = {
    name: string;
    kind: LeaveKind;
    countIn: CountIn;
    applicableGender: ApplicableGender;
    daysPerYear: number | null;
    creditMethod: CreditMethod;
    probationCredit: ProbationCredit;
    yearEndRule: YearEndRule;
    carryForwardLimit: number | null;
    carryForwardExcess: CarryForwardExcess;
    onLeaving: OnLeaving;
    halfDayAllowed: boolean;
    documentRequired: boolean;
    documentAfterDays: number | null;
    documentName: string;
    eventTrigger: EventTrigger;
    eventDateLabel: string;
    eventDays: number | null;
    eventDaysUnit: EventDaysUnit;
    startWindowBefore: number | null;
    startWindowAfter: number | null;
    maternity: MaternityRules | null;
};

export type LeaveType = Omit<
    LeaveTypeInput,
    | 'creditMethod'
    | 'probationCredit'
    | 'yearEndRule'
    | 'carryForwardExcess'
    | 'onLeaving'
    | 'eventTrigger'
    | 'eventDaysUnit'
> & {
    id: string;
    creditMethod: CreditMethod | null;
    probationCredit: ProbationCredit | null;
    yearEndRule: YearEndRule | null;
    carryForwardExcess: CarryForwardExcess | null;
    onLeaving: OnLeaving | null;
    eventTrigger: EventTrigger | null;
    eventDaysUnit: EventDaysUnit | null;
    statutory: 'MATERNITY' | null;
    isActive: boolean;
    updatedAt: string;
    requestCount: number;
    isUsed: boolean;
    appliesToCount: number;
};

export type LeaveTypesResponse = {
    leaveTypes: LeaveType[];
    headcount: number;
    maternityRequired: boolean;
    absenceLadderIds: string[];
};

const base = ({ userType, userId }: UserPayload) => `${userType}/${userId}/payroll/leave-types`;

export const getLeaveTypes = async (payload: UserPayload) => {
    try {
        const res: SuccessGenericResponse<LeaveTypesResponse> = await ApiClient.get(base(payload));
        return res.data;
    } catch (error) {
        return false;
    }
};

export const createLeaveType = async (payload: UserPayload & { input: LeaveTypeInput }) => {
    try {
        const res: SuccessGenericResponse<LeaveType> = await ApiClient.post(
            base(payload),
            payload.input
        );
        return res.data;
    } catch (error) {
        return false;
    }
};

export const updateLeaveType = async (
    payload: UserPayload & { id: string; input: LeaveTypeInput; updatedAt: string }
) => {
    try {
        const res: SuccessGenericResponse<LeaveType> = await ApiClient.put(
            `${base(payload)}/${payload.id}`,
            {
                ...payload.input,
                updatedAt: payload.updatedAt,
            }
        );
        return res.data;
    } catch (error) {
        return false;
    }
};

export const setLeaveTypeActive = async (
    payload: UserPayload & { id: string; isActive: boolean }
) => {
    try {
        const res: SuccessGenericResponse<LeaveType> = await ApiClient.patch(
            `${base(payload)}/${payload.id}/active`,
            {
                isActive: payload.isActive,
            }
        );
        return res.data;
    } catch (error) {
        return false;
    }
};

export const deleteLeaveType = async (payload: UserPayload & { id: string }) => {
    try {
        const res: SuccessGenericResponse<{ id: string }> = await ApiClient.delete(
            `${base(payload)}/${payload.id}`
        );
        return res.data;
    } catch (error) {
        return false;
    }
};
