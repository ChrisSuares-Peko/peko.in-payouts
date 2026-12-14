import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    PaymentLinksKybDetail,
    PaymentLinksKybFilters,
    PaymentLinksKybListResponse,
    PaymentLinksKybMutationResult,
    PaymentLinksKybSummary,
    PaymentLinksKybUpdatePayload,
} from '../types/paymentLinksKyb';

type ApplicationResponse = SuccessGenericResponse<{
    application: PaymentLinksKybDetail;
    vendorEmailError?: string;
}>;

const applicationsPath = ({ userType, userId }: UserPayload) =>
    `${userType}/${userId}/payment/payment-links/kyb/applications`;

const toMutationResult = (resp: ApplicationResponse): PaymentLinksKybMutationResult => ({
    message: resp.message,
    application: resp.data.application,
    vendorEmailError: resp.data.vendorEmailError || null,
});

export const getPaymentLinksKybSummary = async (
    user: UserPayload
): Promise<PaymentLinksKybSummary | false> => {
    try {
        const resp: SuccessGenericResponse<{ summary: PaymentLinksKybSummary }> =
            await ApiClient.get(`${applicationsPath(user)}/summary`);
        return resp.data.summary;
    } catch {
        return false;
    }
};

export const getPaymentLinksKybApplications = async (
    user: UserPayload,
    { searchText, status, page, itemsPerPage }: PaymentLinksKybFilters
): Promise<PaymentLinksKybListResponse | false> => {
    try {
        const resp: SuccessGenericResponse<PaymentLinksKybListResponse> = await ApiClient.get(
            applicationsPath(user),
            {
                params: {
                    page,
                    itemsPerPage,
                    ...(searchText ? { searchText } : {}),
                    ...(status ? { status } : {}),
                },
            }
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const getPaymentLinksKybApplication = async (
    user: UserPayload,
    credentialId: number
): Promise<PaymentLinksKybDetail | false> => {
    try {
        const resp: ApplicationResponse = await ApiClient.get(
            `${applicationsPath(user)}/${credentialId}`
        );
        return resp.data.application;
    } catch {
        return false;
    }
};

export const downloadPaymentLinksKybDocument = async (
    user: UserPayload,
    credentialId: number,
    documentName: string
): Promise<Blob | false> => {
    try {
        return (await ApiClient.get(
            `${applicationsPath(user)}/${credentialId}/documents/${encodeURIComponent(documentName)}`,
            { responseType: 'blob' }
        )) as unknown as Blob;
    } catch {
        return false;
    }
};

export const updatePaymentLinksKybApplication = async (
    user: UserPayload,
    credentialId: number,
    payload: PaymentLinksKybUpdatePayload
): Promise<PaymentLinksKybMutationResult | false> => {
    try {
        const resp: ApplicationResponse = await ApiClient.patch(
            `${applicationsPath(user)}/${credentialId}`,
            payload
        );
        return toMutationResult(resp);
    } catch {
        return false;
    }
};

export const retryPaymentLinksKybVendorEmail = async (
    user: UserPayload,
    credentialId: number
): Promise<PaymentLinksKybMutationResult | false> => {
    try {
        const resp: ApplicationResponse = await ApiClient.post(
            `${applicationsPath(user)}/${credentialId}/vendor-email/retry`,
            {}
        );
        return toMutationResult(resp);
    } catch {
        return false;
    }
};
