import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

// Payroll settings › Leave Policies › Approvals (who approves leave). The server checks every
// value; its messages are toasted by ApiClient, so these return false on error.

// MANAGER = Reporting manager · HR = Admin / HR (the company's Payroll account) ·
// PERSON = one named person (CEO or a manager) · NONE = Level 1 is final (Level 2 only).
export type Approver = { type: 'MANAGER' | 'HR' | 'PERSON' | 'NONE'; employee: string | null };
// SKIP_MANAGER: the employee's manager's manager (old saved value DEPT_HEAD is read as this).
export type Endorser = { type: 'SKIP_MANAGER' | 'PERSON'; employee: string | null };

export type LeaveApprovals = {
    level1: Approver;
    level2: Approver;
    endorsement: { on: boolean; overDays: number; endorser: Endorser };
    // Always 4 slots; null = "No one".
    emailCopies: { on: boolean; people: (string | null)[] };
};

export type ApprovalPerson = { id: string; name: string; designation: string; hasEmail: boolean };

export type LeaveApprovalsResponse = {
    approvals: LeaveApprovals;
    savedAt: string | null;
    people: { ceo: ApprovalPerson[]; managers: ApprovalPerson[]; hrAdmin: ApprovalPerson[] };
    // Saved people who are no longer in any list (left, or no longer a manager).
    formerPeople: { id: string; name: string }[];
};

const base = ({ userType, userId }: UserPayload) =>
    `${userType}/${userId}/payroll/hr-settings/leave-approvals`;

export const getLeaveApprovals = async (payload: UserPayload) => {
    try {
        const res: SuccessGenericResponse<LeaveApprovalsResponse> = await ApiClient.get(
            base(payload)
        );
        return res.data;
    } catch (error) {
        return false;
    }
};

export const saveLeaveApprovals = async (
    payload: UserPayload & { approvals: LeaveApprovals; savedAt: string | null }
) => {
    try {
        const res: SuccessGenericResponse<LeaveApprovalsResponse> = await ApiClient.put(
            base(payload),
            {
                ...payload.approvals,
                savedAt: payload.savedAt,
            }
        );
        return res.data;
    } catch (error) {
        return false;
    }
};
