import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { ExportFormat } from '../types/export';
import { BankPostpaidFilters, PostpaidJournalsResponse } from '../types/postpaidJournals';

const base = ({ userType, userId }: UserPayload) =>
    `${userType}/${userId}/others/accounting/payment-gateways/banks/postpaid`;

const paramsOf = ({
    searchText,
    status,
    bankAccountId,
    ...rest
}: Partial<BankPostpaidFilters>) => ({
    ...rest,
    searchText: searchText || undefined,
    status: status || undefined,
    bankAccountId: bankAccountId || undefined,
});

export const getBankPostpaidPayments = async ({
    userId,
    userType,
    ...filters
}: UserPayload & BankPostpaidFilters) => {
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

export const downloadBankPostpaidPayments = async ({
    userId,
    userType,
    format,
    ...filters
}: UserPayload & { format: ExportFormat } & Omit<BankPostpaidFilters, 'page' | 'itemsPerPage'>) => {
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
