import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { getLeavePolicyPayload, leaveListPayload, LeaveResponse } from '../../types/leaveSection';

export const getleavePoliciesForSelectedEmployee = async (payload: leaveListPayload) => {
    try {
        const resp: SuccessGenericResponse<any> = await ApiClient.get(
            `${payload.userType}/${payload.userId}/payroll/leave-application/all-leaves?`,
            {
                params: {
                    searchText: payload.search,
                    page: payload.start,
                    limit: 10,
                    year: payload.year,
                    month: payload.month,
                },
            }
        );
        const { data } = resp;
        return data;
    } catch (err) {
        return false;
    }
};

export const getAvailableLeavePolicies = async (payload: getLeavePolicyPayload) => {
    try {
        const resp: SuccessGenericResponse<LeaveResponse> = await ApiClient.get(
            `${payload.userType}/${payload.userId}/payroll/leave-component/${payload.employeeId}/leave-policies`
        );
        const { data } = resp;
        return data;
    } catch (err) {
        return false;
    }
};
