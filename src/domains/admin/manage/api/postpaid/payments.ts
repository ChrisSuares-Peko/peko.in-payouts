import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    PaymentActionResult,
    PaymentsListPayload,
    PaymentsListResponse,
    PostpaidPaymentDetail,
    PostpaidPaymentRow,
    ProofFile,
    RecordPaymentPayload,
    VerifyPaymentPayload,
} from '../../types/postpaid/payments';

const base = (userType: string, userId: number) => `${userType}/${userId}/postpaid/payments`;

export const getPayments = async (payload: UserPayload & PaymentsListPayload) => {
    try {
        const resp: SuccessGenericResponse<PaymentsListResponse> = await ApiClient.get(
            base(payload.userType, payload.userId),
            {
                params: {
                    page: payload.page,
                    itemsPerPage: payload.itemsPerPage,
                    ...(payload.status ? { status: payload.status } : {}),
                    ...(payload.method ? { method: payload.method } : {}),
                    ...(payload.searchText ? { searchText: payload.searchText } : {}),
                },
            }
        );
        return { data: resp.data.rows, recordsTotal: resp.data.count, counts: resp.data.counts };
    } catch {
        return false;
    }
};

export const getPayment = async (userType: string, userId: number, id: string) => {
    try {
        const resp: SuccessGenericResponse<{ payment: PostpaidPaymentDetail }> =
            await ApiClient.get(`${base(userType, userId)}/${id}`);
        return resp.data.payment;
    } catch {
        return false;
    }
};

export const getProofFile = async (userType: string, userId: number, id: string) => {
    try {
        const resp: SuccessGenericResponse<ProofFile> = await ApiClient.get(
            `${base(userType, userId)}/${id}/proof`
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const verifyPayment = async (
    userType: string,
    userId: number,
    id: string,
    payload: VerifyPaymentPayload
) => {
    try {
        const resp: SuccessGenericResponse<PaymentActionResult> = await ApiClient.post(
            `${base(userType, userId)}/${id}/verify`,
            payload
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const recordPayment = async (
    userType: string,
    userId: number,
    payload: RecordPaymentPayload
) => {
    try {
        const resp: SuccessGenericResponse<PaymentActionResult> = await ApiClient.post(
            `${base(userType, userId)}/record`,
            payload
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const reversePayment = async (
    userType: string,
    userId: number,
    id: string,
    remarks: string
) => {
    try {
        const resp: SuccessGenericResponse<PaymentActionResult> = await ApiClient.post(
            `${base(userType, userId)}/${id}/reverse`,
            { remarks }
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const rejectPayment = async (
    userType: string,
    userId: number,
    id: string,
    remarks: string
) => {
    try {
        const resp: SuccessGenericResponse<{ payment: PostpaidPaymentRow }> = await ApiClient.post(
            `${base(userType, userId)}/${id}/reject`,
            { remarks }
        );
        return resp.data.payment;
    } catch {
        return false;
    }
};
