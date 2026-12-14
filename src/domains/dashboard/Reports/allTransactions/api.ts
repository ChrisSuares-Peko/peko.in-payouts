import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { SCOPE_VALUES } from './constants';
import {
    AllTransactionDocument,
    AllTransactionDocumentResponse,
    AllTransactionExportFormat,
    AllTransactionFilters,
    AllTransactionQuery,
    AllTransactionScope,
    AllTransactionsResponse,
} from './types';

const base = ({ userType, userId }: UserPayload) => `${userType}/${userId}/others/transactions/all`;

const documentBase = ({ userType, userId }: UserPayload) =>
    `${userType}/${userId}/others/transactions/download`;

const scopeOf = (category: string): Pick<AllTransactionQuery, 'type' | 'categoryName'> => {
    if (!category || category === 'all') return { type: 'all' };
    if (SCOPE_VALUES.includes(category)) return { type: category as AllTransactionScope };
    return { type: 'all', categoryName: category };
};

export const toQuery = (
    filters: AllTransactionFilters,
    { paged = true }: { paged?: boolean } = {}
): AllTransactionQuery => ({
    from: filters.from,
    to: filters.to,
    searchText: filters.searchText || undefined,
    ...scopeOf(filters.category),
    status: filters.filter || undefined,
    sort: filters.sort || undefined,
    sortField: filters.sortField || undefined,
    ...(paged ? { page: filters.page, itemsPerPage: filters.itemsPerPage } : {}),
});

export const getAllTransactions = async (payload: UserPayload & AllTransactionFilters) => {
    try {
        const { userId, userType, ...filters } = payload;
        const resp: SuccessGenericResponse<AllTransactionsResponse> = await ApiClient.get(
            base({ userId, userType }),
            { params: toQuery(filters) }
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};

export const exportAllTransactions = async (
    payload: UserPayload & { format: AllTransactionExportFormat } & AllTransactionFilters
) => {
    try {
        const { userId, userType, format, ...filters } = payload;
        const resp = await ApiClient.get(`${base({ userId, userType })}/export/${format}`, {
            params: toQuery(filters, { paged: false }),
            responseType: 'blob',
        });
        return resp as unknown as Blob;
    } catch (err) {
        return false;
    }
};

export const downloadAllTransactionDocument = async (
    payload: UserPayload & { corporateTxnId: string; document: AllTransactionDocument }
) => {
    try {
        const { userId, userType, corporateTxnId, document } = payload;
        const resp: SuccessGenericResponse<AllTransactionDocumentResponse> = await ApiClient.get(
            `${documentBase({ userId, userType })}/${corporateTxnId}/${document}`
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};
