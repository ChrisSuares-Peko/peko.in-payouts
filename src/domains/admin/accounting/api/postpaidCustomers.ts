import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { ExportFormat } from '../types/export';
import { PostpaidCustomerFilters, PostpaidCustomersResponse } from '../types/postpaidCustomers';

const base = ({ userType, userId }: UserPayload) =>
    `${userType}/${userId}/others/accounting/postpaid-customers`;

const paramsOf = ({
    searchText,
    status,
    settled,
    partnerId,
    ...rest
}: Partial<PostpaidCustomerFilters>) => ({
    ...rest,
    searchText: searchText || undefined,
    status: status || undefined,
    settled: settled || undefined,
    partnerId: partnerId || undefined,
});

export const getPostpaidCustomers = async ({
    userId,
    userType,
    ...filters
}: UserPayload & PostpaidCustomerFilters) => {
    try {
        const resp: SuccessGenericResponse<PostpaidCustomersResponse> = await ApiClient.get(
            base({ userId, userType }),
            { params: paramsOf(filters) }
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};

export const downloadPostpaidCustomers = async ({
    userId,
    userType,
    format,
    ...filters
}: UserPayload & { format: ExportFormat } & Omit<
        PostpaidCustomerFilters,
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
