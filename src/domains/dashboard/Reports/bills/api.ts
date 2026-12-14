import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    BillDocument,
    BillExportFormat,
    BillFilters,
    BillPdfResponse,
    BillsResponse,
} from './types';

const base = ({ userType, userId }: UserPayload) =>
    `${userType}/${userId}/others/transactions/bills`;

const DOCUMENT_PATHS: Record<BillDocument, string> = {
    fullInvoice: 'invoice',
    pekoInvoice: 'peko-invoice',
};

export const getBills = async (payload: UserPayload & BillFilters) => {
    try {
        const { userId, userType, ...filters } = payload;
        const resp: SuccessGenericResponse<BillsResponse> = await ApiClient.get(
            base({ userId, userType }),
            { params: filters }
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};

export const downloadBill = async (
    payload: UserPayload & { orderId: number; document: BillDocument }
) => {
    try {
        const { userId, userType, orderId, document } = payload;
        const resp: SuccessGenericResponse<BillPdfResponse> = await ApiClient.get(
            `${base({ userId, userType })}/${orderId}/${DOCUMENT_PATHS[document]}`
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};

export const exportBills = async (
    payload: UserPayload & { format: BillExportFormat } & Pick<
            BillFilters,
            'from' | 'to' | 'searchText'
        >
) => {
    try {
        const { userId, userType, format, from, to, searchText } = payload;
        const resp = await ApiClient.get(`${base({ userId, userType })}/export/${format}`, {
            params: { from, to, searchText: searchText || undefined },
            responseType: 'blob',
        });
        return resp as unknown as Blob;
    } catch (err) {
        return false;
    }
};
