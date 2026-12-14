import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    SubscriptionRefundResponse,
    SubscriptionRefundQuery,
    SubscriptionRefundPayload,
    UsageRow,
} from '../types/subscriptionRefund';

export const getAllSubscriptions = async (payload: UserPayload & SubscriptionRefundQuery) => {
    try {
        const resp: SuccessGenericResponse<SubscriptionRefundResponse> = await ApiClient.get(
            `${payload.userType}/${payload.userId}/payment/subscription-refund/transactions`,
            {
                params: {
                    searchText: payload.searchText,
                    fromStart: payload.from,
                    endDate: payload.to,
                    corporateId: payload.corporateId,
                    status: payload.status,
                    packageType: payload.packageType,
                    partnerId: payload.partnerId,
                    itemsPerPage: payload.itemsPerPage,
                    page: payload.page,
                },
            }
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};

export const sendRefundOtp = async (payload: UserPayload) => {
    try {
        const resp: SuccessGenericResponse<{ email?: string }> = await ApiClient.get(
            `${payload.userType}/${payload.userId}/payment/subscription-refund/otp`,
            { params: { scope: 'email' } }
        );
        return resp;
    } catch (err) {
        return false;
    }
};

export const sendSubscriptionRefund = async (payload: UserPayload & SubscriptionRefundPayload) => {
    try {
        const resp: SuccessGenericResponse<any> = await ApiClient.put(
            `${payload.userType}/${payload.userId}/payment/subscription-refund`,
            {
                subscriptionId: payload.subscriptionId,
                corporateTxnId: payload.corporateTxnId,
                refundAmount: payload.refundAmount,
                otp: payload.otp,
                scope: 'email',
            }
        );
        return resp;
    } catch (err) {
        return false;
    }
};

export const refreshSubscriptionRefundStatus = async (
    payload: UserPayload & { subscriptionId?: number; corporateTxnId?: string }
) => {
    try {
        const resp: SuccessGenericResponse<{ refundStatus: string }> = await ApiClient.get(
            `${payload.userType}/${payload.userId}/payment/subscription-refund/refresh-status`,
            {
                params: {
                    subscriptionId: payload.subscriptionId,
                    corporateTxnId: payload.corporateTxnId,
                },
            }
        );
        return resp;
    } catch (err) {
        return false;
    }
};

export const validateSubscriptionRefund = async (
    payload: UserPayload & {
        subscriptionId?: number;
        corporateTxnId?: string;
        refundAmount?: string;
    }
): Promise<boolean> => {
    try {
        const resp: SuccessGenericResponse<Record<string, never>> = await ApiClient.get(
            `${payload.userType}/${payload.userId}/payment/subscription-refund/validate`,
            {
                params: {
                    subscriptionId: payload.subscriptionId,
                    corporateTxnId: payload.corporateTxnId,
                    refundAmount: payload.refundAmount,
                },
            }
        );
        return !!resp?.status;
    } catch (err) {
        return false;
    }
};

export const getSubscriptionUsage = async (
    payload: UserPayload & { corporateUserId: number | string }
) => {
    try {
        const resp: SuccessGenericResponse<{ usage: UsageRow[] }> = await ApiClient.get(
            `${payload.userType}/${payload.userId}/officeAndBusiness/subscription-usage`,
            { params: { corporateUserId: payload.corporateUserId } }
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};
