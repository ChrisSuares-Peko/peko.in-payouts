import { UploadedFilePayload } from '@components/molecular/postpaidForm/types';
import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    ActivatePayload,
    ApplicationDocument,
    BillDetail,
    BillPaymentMethod,
    BillsListResponse,
    BillsQuery,
    CreditTransaction,
    MandateStart,
    PagedRows,
    PostpaidAccount,
    PostpaidApplication,
    PostpaidEligibility,
    PostpaidOfferResponse,
    PostpaidPayment,
    PostpaidStatement,
    PostpaidSummary,
    PostpaidFormResponse,
    PostpaidWallet,
    SaveApplicationOutcome,
    SavedCard,
    SubmitPaymentPayload,
    TransactionsQuery,
} from '../types';

const base = (userType: string, userId: number) => `${userType}/${userId}/postpaid`;

export const getPostpaidForm = async ({ userType, userId }: UserPayload) => {
    try {
        const resp: SuccessGenericResponse<PostpaidFormResponse> = await ApiClient.get(
            `${base(userType, userId)}/form`
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const getPostpaidApplication = async ({ userType, userId }: UserPayload, silent = false) => {
    try {
        const url = `${base(userType, userId)}/application`;
        const resp: SuccessGenericResponse<{ application: PostpaidApplication | null }> = silent
            ? await ApiClient.get(url, { skipGlobalErrorHandler: true })
            : await ApiClient.get(url);
        return resp.data;
    } catch {
        return false;
    }
};

export const savePostpaidApplication = async (
    { userType, userId }: UserPayload,
    payload: { answers: Record<string, unknown>; submit: boolean }
): Promise<SaveApplicationOutcome> => {
    try {
        const resp: SuccessGenericResponse<{ application: PostpaidApplication }> =
            await ApiClient.post(`${base(userType, userId)}/applications`, payload);
        return { ok: true, application: resp.data.application };
    } catch (error) {
        const details = (
            error as {
                response?: {
                    data?: {
                        data?: {
                            fieldErrors?: Record<string, string>;
                            documentErrors?: Record<string, string>;
                        };
                    };
                };
            }
        )?.response?.data?.data;
        if (details?.fieldErrors || details?.documentErrors) {
            return {
                ok: false,
                fieldErrors: details.fieldErrors ?? {},
                documentErrors: details.documentErrors ?? {},
            };
        }
        return false;
    }
};

export const uploadPostpaidDocument = async (
    { userType, userId }: UserPayload,
    applicationId: string,
    documentType: string,
    file: UploadedFilePayload
) => {
    try {
        const resp: SuccessGenericResponse<{ document: ApplicationDocument }> =
            await ApiClient.post(
                `${base(userType, userId)}/applications/${applicationId}/documents`,
                { documentType, file }
            );
        return resp.data.document;
    } catch {
        return false;
    }
};

export const resubmitPostpaidApplication = async (
    { userType, userId }: UserPayload,
    applicationId: string
) => {
    try {
        const resp: SuccessGenericResponse<{ application: PostpaidApplication }> =
            await ApiClient.post(
                `${base(userType, userId)}/applications/${applicationId}/resubmit`,
                {}
            );
        return resp.data.application;
    } catch {
        return false;
    }
};

export const getPostpaidOffer = async ({ userType, userId }: UserPayload) => {
    try {
        const resp: SuccessGenericResponse<PostpaidOfferResponse> = await ApiClient.get(
            `${base(userType, userId)}/offer`
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const activatePostpaid = async (
    { userType, userId }: UserPayload,
    applicationId: string,
    payload: ActivatePayload
) => {
    try {
        const resp: SuccessGenericResponse<{
            account: PostpaidAccount;
            application: PostpaidApplication;
        }> = await ApiClient.post(
            `${base(userType, userId)}/applications/${applicationId}/activate`,
            payload
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const getPostpaidSummary = async ({ userType, userId }: UserPayload) => {
    try {
        const resp: SuccessGenericResponse<{ summary: PostpaidSummary }> = await ApiClient.get(
            `${base(userType, userId)}/summary`,
            { skipGlobalErrorHandler: true }
        );
        return resp.data.summary;
    } catch {
        return false;
    }
};

export const getPostpaidWallet = async ({ userType, userId }: UserPayload) => {
    try {
        const resp: SuccessGenericResponse<{ wallet: PostpaidWallet | null }> = await ApiClient.get(
            `${base(userType, userId)}/wallet`
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const getPostpaidTransactions = async (
    { userType, userId }: UserPayload,
    query: TransactionsQuery
) => {
    try {
        const resp: SuccessGenericResponse<PagedRows<CreditTransaction>> = await ApiClient.get(
            `${base(userType, userId)}/transactions`,
            {
                params: {
                    page: query.page,
                    itemsPerPage: query.itemsPerPage,
                    ...(query.service ? { service: query.service } : {}),
                    ...(query.from ? { from: query.from } : {}),
                    ...(query.to ? { to: query.to } : {}),
                    ...(query.q ? { q: query.q } : {}),
                },
            }
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const getPostpaidBills = async ({ userType, userId }: UserPayload, query: BillsQuery) => {
    try {
        const resp: SuccessGenericResponse<BillsListResponse> = await ApiClient.get(
            `${base(userType, userId)}/bills`,
            {
                params: {
                    page: query.page,
                    itemsPerPage: query.itemsPerPage,
                    ...(query.year ? { year: query.year } : {}),
                    ...(query.q ? { q: query.q } : {}),
                },
            }
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const getPostpaidBill = async ({ userType, userId }: UserPayload, billMonth: string) => {
    try {
        const resp: SuccessGenericResponse<{ bill: BillDetail }> = await ApiClient.get(
            `${base(userType, userId)}/bills/${billMonth}`
        );
        return resp.data.bill;
    } catch {
        return false;
    }
};

export const getPostpaidStatement = async (
    { userType, userId }: UserPayload,
    billMonth: string
) => {
    try {
        const resp: SuccessGenericResponse<{ statement: PostpaidStatement }> = await ApiClient.get(
            `${base(userType, userId)}/bills/${billMonth}/statement`
        );
        return resp.data.statement;
    } catch {
        return false;
    }
};

export const downloadPostpaidStatementPdf = async (
    { userType, userId }: UserPayload,
    billMonth: string
) => {
    try {
        const resp = await ApiClient.get(
            `${base(userType, userId)}/bills/${billMonth}/statement.pdf`,
            { responseType: 'blob' }
        );
        return resp as unknown as Blob;
    } catch {
        return false;
    }
};

export const submitPostpaidPayment = async (
    { userType, userId }: UserPayload,
    payload: SubmitPaymentPayload
) => {
    try {
        const resp: SuccessGenericResponse<{ payment: PostpaidPayment }> = await ApiClient.post(
            `${base(userType, userId)}/payments`,
            payload
        );
        return resp.data.payment;
    } catch {
        return false;
    }
};

export const getPostpaidPayments = async (
    { userType, userId }: UserPayload,
    query: { page: number; itemsPerPage: number }
) => {
    try {
        const resp: SuccessGenericResponse<PagedRows<PostpaidPayment>> = await ApiClient.get(
            `${base(userType, userId)}/payments`,
            { params: query }
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const getPostpaidCards = async ({ userType, userId }: UserPayload) => {
    try {
        const resp: SuccessGenericResponse<{ cards: SavedCard[] }> = await ApiClient.get(
            `${base(userType, userId)}/cards`
        );
        return resp.data.cards;
    } catch {
        return false;
    }
};

export const startPostpaidMandate = async ({ userType, userId }: UserPayload) => {
    try {
        const resp: SuccessGenericResponse<{ mandate: MandateStart }> = await ApiClient.post(
            `${base(userType, userId)}/cards/mandate`,
            {}
        );
        return resp.data.mandate;
    } catch {
        return false;
    }
};

export const setPostpaidAutopay = async ({ userType, userId }: UserPayload, enabled: boolean) => {
    try {
        const resp: SuccessGenericResponse<{
            autopayEnabled: boolean;
            paymentMethod: BillPaymentMethod;
        }> = await ApiClient.put(`${base(userType, userId)}/autopay`, { enabled });
        return resp.data;
    } catch {
        return false;
    }
};

export const deletePostpaidDocument = async (
    { userType, userId }: UserPayload,
    applicationId: string,
    documentId: string
) => {
    try {
        await ApiClient.delete(
            `${base(userType, userId)}/applications/${applicationId}/documents/${documentId}`
        );
        return true;
    } catch {
        return false;
    }
};

export const getPostpaidEligibility = async (
    { userType, userId }: UserPayload,
    query: { service: string; amount: number }
) => {
    try {
        const resp: SuccessGenericResponse<{ eligibility: PostpaidEligibility }> =
            await ApiClient.get(`${base(userType, userId)}/eligibility`, { params: query });
        return resp.data;
    } catch {
        return false;
    }
};
