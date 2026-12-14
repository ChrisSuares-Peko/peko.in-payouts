import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    ManualSubscriptionCatalogue,
    ManualSubscriptionQuote,
    ManualSubscriptionQuoteParams,
    ManualSubscriptionQuoteResult,
    ManualSubscriptionRecordPayload,
    ManualSubscriptionRecordResult,
    ManualSubscriptionRecorded,
} from '../types/manualSubscription';

const base = ({ userType, userId }: UserPayload) =>
    `${userType}/${userId}/payment-gateway/subscription/manual`;

const statusOf = (error: unknown) =>
    (error as { response?: { status?: number } })?.response?.status;

const reasonOf = (error: unknown) =>
    (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? null;

export const getManualSubscriptionPackages = async (
    payload: UserPayload & { credentialId: string }
) => {
    try {
        const { userId, userType, credentialId } = payload;
        const resp: SuccessGenericResponse<ManualSubscriptionCatalogue> = await ApiClient.get(
            `${base({ userId, userType })}/packages`,
            { params: { credentialId } }
        );
        return resp.data;
    } catch (error) {
        return false;
    }
};

export const getManualSubscriptionQuote = async (
    payload: UserPayload & ManualSubscriptionQuoteParams
): Promise<ManualSubscriptionQuoteResult> => {
    try {
        const { userId, userType, ...params } = payload;
        const resp: SuccessGenericResponse<ManualSubscriptionQuote> = await ApiClient.get(
            `${base({ userId, userType })}/quote`,
            { params, skipErrorToast: true }
        );
        return { ok: true, quote: resp.data };
    } catch (error) {
        return { ok: false, reason: reasonOf(error), refused: statusOf(error) === 409 };
    }
};

export const recordManualSubscription = async (
    payload: UserPayload & ManualSubscriptionRecordPayload
): Promise<ManualSubscriptionRecordResult> => {
    try {
        const { userId, userType, ...body } = payload;
        const resp: SuccessGenericResponse<ManualSubscriptionRecorded> = await ApiClient.post(
            base({ userId, userType }),
            body
        );
        return { success: true, ...resp.data };
    } catch (error) {
        return { success: false, reason: reasonOf(error) };
    }
};
