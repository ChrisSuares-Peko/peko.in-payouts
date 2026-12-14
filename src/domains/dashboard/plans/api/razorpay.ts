import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';
import { accessKeys } from '@utils/accessKeys';

import {
    RazorpayAddonPaymentPayload,
    RazorpayAutoPayMethod,
    RazorpayMandateStartResponse,
    RazorpayMandateStatusResponse,
    RazorpayPlanKind,
    RazorpayPlanOrderResponse,
    RazorpayPlanPaymentPayload,
} from '../types/razorpay';

const razorpayUrl = ({ userType, userId }: UserPayload, path: string) =>
    `${userType}/${userId}/payment-gateway/razorpay-gateway/${path}`;

// null = the server answered (ApiClient already toasted it); false = no answer at all
const toFailure = (err: any) => (err?.response?.data ? null : false);

export const startRazorpayAutoPay = async (
    user: UserPayload,
    payload: RazorpayPlanPaymentPayload & { method: RazorpayAutoPayMethod }
) => {
    try {
        const resp: SuccessGenericResponse<RazorpayMandateStartResponse> = await ApiClient.post(
            razorpayUrl(user, 'create-subscription-mandate'),
            {
                // accessKey + amount are what validateAmount checks, as for the Cashfree plan start
                accessKey: accessKeys.purchaseSubscription,
                packageId: payload.packageId,
                billingType: payload.billingType,
                amount: payload.amount,
                pgAmount: payload.amount,
                couponCode: payload.couponCode,
                method: payload.method,
            }
        );
        return resp.data;
    } catch (err: any) {
        return toFailure(err);
    }
};

// One-time annual plan (no auto-renewal) on the same Razorpay account
export const startRazorpayPlanOrder = async (
    user: UserPayload,
    payload: RazorpayPlanPaymentPayload
) => {
    try {
        const resp: SuccessGenericResponse<RazorpayPlanOrderResponse> = await ApiClient.post(
            razorpayUrl(user, 'create-plan-order'),
            {
                accessKey: accessKeys.purchaseSubscription,
                packageId: payload.packageId,
                billingType: payload.billingType,
                amount: payload.amount,
                pgAmount: payload.amount,
                couponCode: payload.couponCode,
            }
        );
        return resp.data;
    } catch (err: any) {
        return toFailure(err);
    }
};

// Add-on bought on the same Razorpay account; its status/complete share the plan-order endpoints
export const startRazorpayAddonOrder = async (
    user: UserPayload,
    payload: RazorpayAddonPaymentPayload
) => {
    try {
        const resp: SuccessGenericResponse<RazorpayPlanOrderResponse> = await ApiClient.post(
            razorpayUrl(user, 'create-addon-order'),
            {
                isAddOns: true,
                accessKey: accessKeys.purchaseSubscription,
                amount: payload.pgAmount,
                pgAmount: payload.pgAmount,
                packageId: payload.packageId,
                addonsAccessKey: payload.addonsAccessKey,
                quantity: payload.quantity,
                // validateAmount prices add-ons from addonQuantity
                addonQuantity: payload.quantity,
                isDynamicUnitPricing: payload.isDynamicUnitPricing,
            }
        );
        return resp.data;
    } catch (err: any) {
        return toFailure(err);
    }
};

// Auto-renewal signups live under subscription-mandate, one-time plans under plan-order
const statusPath = (kind: RazorpayPlanKind, paymentRefId: string) =>
    kind === 'ONE_TIME' ? `plan-order/${paymentRefId}` : `subscription-mandate/${paymentRefId}`;

// Asks the backend to read the order from Razorpay and activate the plan if it is paid
export const completeRazorpayPlan = async (
    user: UserPayload,
    paymentRefId: string,
    kind: RazorpayPlanKind = 'AUTO_PAY'
) => {
    try {
        const resp: SuccessGenericResponse<RazorpayMandateStatusResponse> = await ApiClient.post(
            razorpayUrl(user, `${statusPath(kind, paymentRefId)}/complete`),
            {}
        );
        return resp.data;
    } catch (err: any) {
        return toFailure(err);
    }
};

export const getRazorpayPlanStatus = async (
    user: UserPayload,
    paymentRefId: string,
    kind: RazorpayPlanKind = 'AUTO_PAY'
) => {
    try {
        const resp: SuccessGenericResponse<RazorpayMandateStatusResponse> = await ApiClient.get(
            razorpayUrl(user, statusPath(kind, paymentRefId))
        );
        return resp.data;
    } catch (err: any) {
        return toFailure(err);
    }
};
