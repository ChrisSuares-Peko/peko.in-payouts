import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    PhysicalPurchaseRow,
    PhysicalPurchaseShipping,
    PhysicalPurchasesListPayload,
    PhysicalPurchasesListResponse,
} from '../types/corporateCardPhysicalPurchases';

// Served by paymentGateway: the orders table is the payment record, and corporateCard sits on a
// separate database that cannot see it.
const base = (userType: string, userId: number) =>
    `${userType}/${userId}/payment-gateway/corporate-cards/physical-purchases`;

export const getPhysicalCardPurchases = async (
    payload: UserPayload & PhysicalPurchasesListPayload
) => {
    try {
        const resp: SuccessGenericResponse<PhysicalPurchasesListResponse> = await ApiClient.get(
            base(payload.userType, payload.userId),
            {
                params: {
                    page: payload.page,
                    itemsPerPage: payload.itemsPerPage,
                    ...(payload.state ? { state: payload.state } : {}),
                    ...(payload.search ? { search: payload.search } : {}),
                    ...(payload.from ? { from: payload.from } : {}),
                    ...(payload.to ? { to: payload.to } : {}),
                },
            }
        );
        return {
            data: resp.data.rows,
            recordsTotal: resp.data.count,
            summary: resp.data.summary || {},
        };
    } catch {
        return false as const;
    }
};

// Replays the purchase against corporateCard. Refused server-side unless the issuer provably never
// produced a card, so a retry can never order a second card against one payment.
export const retryPhysicalCardPurchase = async (
    userType: string,
    userId: number,
    paymentRefId: string,
    shipping?: PhysicalPurchaseShipping
) => {
    const resp: SuccessGenericResponse<PhysicalPurchaseRow> = await ApiClient.post(
        `${base(userType, userId)}/${encodeURIComponent(paymentRefId)}/retry`,
        shipping ? { shipping } : {}
    );
    return resp;
};

// Sends the refund to Cashfree through cancelPGTransaction — the same call every other vertical
// refunds through. Idempotent on the payment reference, and refused server-side unless the issuer
// provably never produced a card.
export const requestPhysicalCardRefund = async (
    userType: string,
    userId: number,
    paymentRefId: string,
    note: string
) => {
    const resp: SuccessGenericResponse<PhysicalPurchaseRow> = await ApiClient.post(
        `${base(userType, userId)}/${encodeURIComponent(paymentRefId)}/refund`,
        { note }
    );
    return resp;
};
