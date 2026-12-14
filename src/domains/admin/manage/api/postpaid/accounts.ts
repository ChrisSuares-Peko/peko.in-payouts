import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    AccountsListPayload,
    AccountsListResponse,
    LimitChangePayload,
    PostpaidAccountDetail,
} from '../../types/postpaid/accounts';

const base = (userType: string, userId: number) => `${userType}/${userId}/postpaid/accounts`;

export const getAccounts = async (payload: UserPayload & AccountsListPayload) => {
    try {
        const resp: SuccessGenericResponse<AccountsListResponse> = await ApiClient.get(
            base(payload.userType, payload.userId),
            {
                params: {
                    page: payload.page,
                    itemsPerPage: payload.itemsPerPage,
                    ...(payload.status ? { status: payload.status } : {}),
                    ...(payload.searchText ? { searchText: payload.searchText } : {}),
                    ...(payload.paymentMethod ? { paymentMethod: payload.paymentMethod } : {}),
                },
            }
        );
        return {
            data: resp.data.rows,
            recordsTotal: resp.data.count,
            counts: resp.data.counts,
            totals: resp.data.totals,
        };
    } catch {
        return false;
    }
};

export const getAccount = async (userType: string, userId: number, id: string) => {
    try {
        const resp: SuccessGenericResponse<{ account: PostpaidAccountDetail }> =
            await ApiClient.get(`${base(userType, userId)}/${id}`);
        return resp.data.account;
    } catch {
        return false;
    }
};

export const freezeAccount = async (
    userType: string,
    userId: number,
    id: string,
    remarks: string
) => {
    try {
        const resp: SuccessGenericResponse<{ account: { id: string; status: string } }> =
            await ApiClient.post(`${base(userType, userId)}/${id}/freeze`, { remarks });
        return resp.data.account;
    } catch {
        return false;
    }
};

export const unfreezeAccount = async (
    userType: string,
    userId: number,
    id: string,
    remarks: string
) => {
    try {
        const resp: SuccessGenericResponse<{ account: { id: string; status: string } }> =
            await ApiClient.post(`${base(userType, userId)}/${id}/unfreeze`, { remarks });
        return resp.data.account;
    } catch {
        return false;
    }
};

export const waiveFee = async (
    userType: string,
    userId: number,
    id: string,
    transactionId: string,
    remarks: string
) => {
    try {
        const resp: SuccessGenericResponse<{ feeId: string }> = await ApiClient.post(
            `${base(userType, userId)}/${id}/fees/${transactionId}/waive`,
            { remarks }
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const requestLimitChange = async (
    userType: string,
    userId: number,
    id: string,
    payload: LimitChangePayload
) => {
    try {
        const resp: SuccessGenericResponse<{ approvalId: string; status: string }> =
            await ApiClient.post(`${base(userType, userId)}/${id}/limit-change`, payload);
        return resp.data;
    } catch {
        return false;
    }
};
