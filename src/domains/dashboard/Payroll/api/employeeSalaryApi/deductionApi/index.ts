import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    addDeductionPayload,
    getDeductionPayload,
    singleDeductionPayload,
    updateDeductionPayload,
} from '../../../types/salaryProfileTypes/deductionTypes';

export const addDeduction = async (payload: addDeductionPayload) => {
    const reqbody = {
        deductionFor: payload.deductionFor,
        note: payload.note,
        amount: payload.amount,
        month: payload.month,
        year: payload.year,
    };
    try {
        const resp: SuccessGenericResponse<any> = await ApiClient.post(
            `${payload.userType}/${payload.userId}/payroll/deductions/${payload.employeeId}/direct`,
            reqbody
        );

        return resp;
    } catch (err) {
        return false;
    }
};

export const getDeduction = async (payload: getDeductionPayload) => {
    try {
        const resp: SuccessGenericResponse<any> = await ApiClient.get(
            `${payload.userType}/${payload.userId}/payroll/deductions/${payload.eId}`,
            {
                params: {
                    page: payload.page,
                    limit: payload.limit,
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

export const updateDeduction = async (payload: updateDeductionPayload) => {
    const reqbody = {
        deductionFor: payload.deductionFor,
        note: payload.note,
        amount: payload.amount,
    };
    try {
        const resp: SuccessGenericResponse<any> = await ApiClient.put(
            `${payload.userType}/${payload.userId}/payroll/deductions/${payload.employeeId}/${payload.id}`,
            reqbody
        );
        const { data } = resp;
        return data;
    } catch (err) {
        return false;
    }
};

// The most Add/Edit Deduction accepts for the employee and month (the month's net pay less
// other one-time deductions). Pass deductionId when editing so its own amount is left out.
export const getDeductionLimit = async (payload: {
    userType: string;
    userId: string | number;
    employeeId: string;
    month: number;
    year: number;
    deductionId?: string;
}) => {
    try {
        const resp: SuccessGenericResponse<{ maxAmount: number | null }> = await ApiClient.get(
            `${payload.userType}/${payload.userId}/payroll/deductions/${payload.employeeId}/limit`,
            { params: { month: payload.month, year: payload.year, deductionId: payload.deductionId } }
        );
        return resp?.data?.maxAmount ?? null;
    } catch (err) {
        return null;
    }
};

export const deleteDeduction = async (payload: singleDeductionPayload) => {
    try {
        const resp: SuccessGenericResponse<any> = await ApiClient.delete(
            `${payload.userType}/${payload.userId}/payroll/deductions/${payload.eId}/${payload.deductionId}`
        );
        const { data } = resp;
        return data;
    } catch (err) {
        return false;
    }
};
