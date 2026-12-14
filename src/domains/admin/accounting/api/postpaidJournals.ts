import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { ExportFormat } from '../types/export';
import {
    PostpaidJournalFilters,
    PostpaidJournalRetryResult,
    PostpaidJournalsResponse,
} from '../types/postpaidJournals';

const base = ({ userType, userId }: UserPayload) =>
    `${userType}/${userId}/others/accounting/postpaid-journals`;

const paramsOf = ({ searchText, status, ...rest }: Partial<PostpaidJournalFilters>) => ({
    ...rest,
    searchText: searchText || undefined,
    status: status || undefined,
});

export const getPostpaidJournals = async ({
    userId,
    userType,
    ...filters
}: UserPayload & PostpaidJournalFilters) => {
    try {
        const resp: SuccessGenericResponse<PostpaidJournalsResponse> = await ApiClient.get(
            base({ userId, userType }),
            { params: paramsOf(filters) }
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};

export const downloadPostpaidJournals = async ({
    userId,
    userType,
    format,
    ...filters
}: UserPayload & { format: ExportFormat } & Omit<
        PostpaidJournalFilters,
        'page' | 'itemsPerPage'
    >) => {
    try {
        const resp = await ApiClient.get(`${base({ userId, userType })}/export/${format}`, {
            params: paramsOf(filters),
            responseType: 'blob',
        });
        return resp as unknown as Blob;
    } catch (err) {
        return false;
    }
};

export const retryPostpaidJournal = async ({
    userId,
    userType,
    paymentId,
}: UserPayload & { paymentId: string }) => {
    try {
        const resp: SuccessGenericResponse<PostpaidJournalRetryResult> = await ApiClient.post(
            `${base({ userId, userType })}/${encodeURIComponent(paymentId)}/retry`,
            undefined,
            { skipGlobalErrorHandler: true }
        );
        return { ok: true as const, data: resp.data, message: resp.message };
    } catch (err: any) {
        return {
            ok: false as const,
            message:
                err?.response?.data?.message || err?.message || 'Could not send it to the books',
        };
    }
};
