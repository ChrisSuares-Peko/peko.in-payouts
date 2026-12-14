import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    CtrlPayKybListPayload,
    CtrlPayKybListResponse,
    CtrlPayKybSummary,
} from '../types/ctrlPayKyb';

const base = (userType: string, userId: number) =>
    `${userType}/${userId}/officeAndBusiness/ctrlpay-kyb`;

export const getCtrlPayKybSummary = async (userType: string, userId: number) => {
    try {
        const resp: SuccessGenericResponse<{ summary: CtrlPayKybSummary }> = await ApiClient.get(
            `${base(userType, userId)}/summary`
        );
        return resp.data.summary;
    } catch {
        return false;
    }
};

export const delinkCtrlPayAccount = async (
    userType: string,
    userId: number,
    corporateId: number
) => {
    try {
        await ApiClient.post(`${base(userType, userId)}/${corporateId}/delink`);
        return true;
    } catch {
        return false;
    }
};

export const getCtrlPayKybList = async (payload: UserPayload & CtrlPayKybListPayload) => {
    try {
        const resp: SuccessGenericResponse<CtrlPayKybListResponse> = await ApiClient.get(
            base(payload.userType, payload.userId),
            {
                params: {
                    page: payload.page,
                    itemsPerPage: payload.itemsPerPage,
                    ...(payload.searchText ? { searchText: payload.searchText } : {}),
                    ...(payload.status ? { status: payload.status } : {}),
                },
            }
        );
        return resp.data;
    } catch {
        return false;
    }
};
