import { CommonFileBuffer, SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { getData } from '../types/index';
import { AllPaymentLinkOrderResponse, PaymentLinkStatusOption } from '../types/paymentLinks';

export const getPaymentLinkStatusOptionsApi = async ({ userId, userType }: UserPayload) => {
    try {
        const resp: SuccessGenericResponse<PaymentLinkStatusOption[]> = await ApiClient.get(
            `${userType}/${userId}/others/reports/payment-links-orders/statuses`
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};

export const getAllPaymentLinksOrders = async (payload: UserPayload & getData) => {
    try {
        const resp: SuccessGenericResponse<AllPaymentLinkOrderResponse> = await ApiClient.get(
            `${payload.userType}/${payload.userId}/others/reports/payment-links-orders`,
            {
                params: {
                    sort: payload.sort,
                    page: payload.page,
                    searchText: payload.searchText,
                    itemsPerPage: payload.itemsPerPage,
                    to: payload.to,
                    from: payload.from,
                    corporateId: payload.id,
                    sortField: payload.sortField,
                    status: payload.category,
                },
            }
        );
        const { data } = resp;
        return data;
    } catch (err) {
        return false;
    }
};

export const getFileBufferReport = async (payload: UserPayload & getData) => {
    try {
        const resp: SuccessGenericResponse<CommonFileBuffer> = await ApiClient.get(
            `${payload.userType}/${payload.userId}/others/reports/payment-links/${payload.type}`,
            {
                params: {
                    sort: payload.sort,
                    searchText: payload.searchText,
                    to: payload.to,
                    from: payload.from,
                    corporateId: payload.id,
                    status: payload.category,
                },
            }
        );
        const { data } = resp;
        return data;
    } catch (err) {
        return false;
    }
};
