import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    LedgerStatementData,
    LedgerStatementFilters,
} from '../components/ledgers/LedgerStatementPanel';
import { ExportFormat } from '../types/export';
import { SubscriberLedgerTabResponse, SubscriberTransactionEntry } from '../types/subscriberLedger';
import {
    PostpaidBillResponse,
    PostpaidBillsResponse,
    PostpaidListFilters,
} from '../types/subscriberPostpaid';

type PostpaidTarget = UserPayload & { credentialId: string };

export type PostpaidStatementResponse = LedgerStatementData & { subscriberName: string | null };

const base = ({ userType, userId, credentialId }: PostpaidTarget) =>
    `${userType}/${userId}/others/accounting/subscribers/${encodeURIComponent(credentialId)}/postpaid`;

const getJson = async <T>(url: string, params?: object) => {
    try {
        const resp: SuccessGenericResponse<T> = await ApiClient.get(url, { params });
        return resp.data;
    } catch (err) {
        return false;
    }
};

const getBlob = async (url: string, params?: object) => {
    try {
        const resp = await ApiClient.get(url, { params, responseType: 'blob' });
        return resp as unknown as Blob;
    } catch (err) {
        return false;
    }
};

export const getPostpaidTransactions = ({
    userId,
    userType,
    credentialId,
    ...filters
}: PostpaidTarget & PostpaidListFilters) =>
    getJson<SubscriberLedgerTabResponse<SubscriberTransactionEntry>>(
        `${base({ userId, userType, credentialId })}/transactions`,
        filters
    );

export const getPostpaidBills = ({
    userId,
    userType,
    credentialId,
    ...filters
}: PostpaidTarget & PostpaidListFilters) =>
    getJson<PostpaidBillsResponse>(`${base({ userId, userType, credentialId })}/bills`, filters);

export const downloadPostpaidList = ({
    userId,
    userType,
    credentialId,
    list,
    format,
    from,
    to,
    searchText,
    status,
}: PostpaidTarget & { list: 'transactions' | 'bills'; format: ExportFormat } & Pick<
        PostpaidListFilters,
        'from' | 'to' | 'searchText' | 'status'
    >) =>
    getBlob(`${base({ userId, userType, credentialId })}/${list}/export/${format}`, {
        from,
        to,
        searchText: searchText || undefined,
        status: status || undefined,
    });

export const getPostpaidBill = ({
    userId,
    userType,
    credentialId,
    billMonth,
}: PostpaidTarget & { billMonth: string }) =>
    getJson<PostpaidBillResponse>(`${base({ userId, userType, credentialId })}/bills/${billMonth}`);

export const downloadPostpaidBill = ({
    userId,
    userType,
    credentialId,
    billMonth,
}: PostpaidTarget & { billMonth: string }) =>
    getBlob(`${base({ userId, userType, credentialId })}/bills/${billMonth}/pdf`);

export const getPostpaidStatement = ({
    userId,
    userType,
    credentialId,
    ...filters
}: PostpaidTarget & LedgerStatementFilters) =>
    getJson<PostpaidStatementResponse>(
        `${base({ userId, userType, credentialId })}/statement`,
        filters
    );

export const downloadPostpaidStatement = ({
    userId,
    userType,
    credentialId,
    format,
    ...filters
}: PostpaidTarget & { format: 'export' | 'pdf' } & LedgerStatementFilters) =>
    getBlob(`${base({ userId, userType, credentialId })}/statement/${format}`, filters);
