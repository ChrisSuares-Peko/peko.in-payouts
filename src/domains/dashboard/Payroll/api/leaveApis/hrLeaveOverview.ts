import { SuccessGenericResponse } from '@customtypes/general';
import { TeamCalendar } from '@src/domains/employee/types';
import { ApiClient } from '@src/services/config';

import { HrScope } from './hrLeaveRequests';

// Payroll → Leave → Overview: the four counts, who is off today and the company leave
// calendar for a month (same shape as ESS → My team's, with "Leave to approve" for HR).

export interface HrLeaveOverview {
    counts: {
        offToday: number;
        employees: number;
        offThisWeek: number;
        waiting: number;
        takenThisMonth: number;
        monthLabel: string;
    };
    offToday: {
        employee: { id: string; name: string };
        typeName: string;
        halfDay: string | null;
    }[];
    // Today is a weekly off ('WEEKLY_OFF') or a public holiday (its name); null on a working day.
    offDay: string | null;
    calendar: TeamCalendar;
}

export const getHrLeaveOverview = async (
    { userType, userId }: HrScope,
    month: string
): Promise<HrLeaveOverview> => {
    const resp: SuccessGenericResponse<HrLeaveOverview> = await ApiClient.get(
        `${userType}/${userId}/payroll/leave-application/overview?month=${month}`
    );
    return resp.data;
};
