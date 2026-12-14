import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    CardAccount,
    CardAccountPayload,
    ChartResponse,
    ExportItem,
    ExportResponse,
    ExportScope,
    HistoryResponse,
    OverviewResponse,
    ProviderOrganization,
    ProviderSlug,
    RetryEntry,
    TransactionsQuery,
    TransactionsResponse,
} from '../types';

const root = (payload: UserPayload) =>
    `${payload.userType}/${payload.userId}/others/accounting-export`;

const base = (payload: UserPayload, scope: ExportScope = 'reports') =>
    scope === 'corporate-cards' ? `${root(payload)}/corporate-cards` : root(payload);

const request = async <T>(call: () => Promise<SuccessGenericResponse<T>>) => {
    try {
        const res = await call();
        return res.data;
    } catch (error) {
        return false as const;
    }
};

export const getOverview = <T extends OverviewResponse = OverviewResponse>(
    payload: UserPayload,
    scope: ExportScope = 'reports'
) => request<T>(() => ApiClient.get(`${base(payload, scope)}/overview`));

export const connectProvider = (
    payload: UserPayload,
    slug: ProviderSlug,
    scope: ExportScope = 'reports'
) =>
    request<{ authorizeUrl: string }>(() =>
        ApiClient.post(
            `${root(payload)}/${slug}/connect`,
            scope === 'reports' ? {} : { returnTo: scope }
        )
    );

export const getOrganizations = (payload: UserPayload, slug: ProviderSlug) =>
    request<{ organizations: ProviderOrganization[] }>(() =>
        ApiClient.get(`${root(payload)}/${slug}/organizations`)
    );

export const selectOrganization = (
    payload: UserPayload,
    slug: ProviderSlug,
    organizationId: string
) =>
    request<{ status: string; active: ProviderSlug | null }>(() =>
        ApiClient.post(`${root(payload)}/${slug}/select-organization`, { organizationId })
    );

export const activateProvider = (payload: UserPayload, slug: ProviderSlug) =>
    request<{ active: ProviderSlug }>(() =>
        ApiClient.post(`${root(payload)}/${slug}/activate`, {})
    );

export const disconnectProvider = (payload: UserPayload, slug: ProviderSlug) =>
    request<{ status: string; active: ProviderSlug | null }>(() =>
        ApiClient.post(`${root(payload)}/${slug}/disconnect`, {})
    );

export const getChart = (payload: UserPayload, slug: ProviderSlug) =>
    request<ChartResponse>(() => ApiClient.get(`${root(payload)}/${slug}/chart`));

export const syncChart = (payload: UserPayload, slug: ProviderSlug) =>
    request<ChartResponse>(() => ApiClient.post(`${root(payload)}/${slug}/chart/sync`, {}));

export const getTransactions = (
    payload: UserPayload,
    query: TransactionsQuery,
    scope: ExportScope = 'reports'
) =>
    request<TransactionsResponse>(() =>
        ApiClient.get(`${base(payload, scope)}/transactions`, { params: query })
    );

export const exportRows = (
    payload: UserPayload,
    slug: ProviderSlug,
    items: ExportItem[],
    scope: ExportScope = 'reports'
) =>
    request<ExportResponse>(() =>
        ApiClient.post(`${base(payload, scope)}/${slug}/export`, { items })
    );

export const retryExport = (
    payload: UserPayload,
    slug: ProviderSlug,
    entries: RetryEntry[],
    scope: ExportScope = 'reports'
) =>
    request<ExportResponse>(() =>
        ApiClient.post(`${base(payload, scope)}/${slug}/export/retry`, { entries })
    );

export const getHistory = (
    payload: UserPayload,
    params: { provider?: ProviderSlug | ''; page: number; itemsPerPage: number },
    scope: ExportScope = 'reports'
) => request<HistoryResponse>(() => ApiClient.get(`${base(payload, scope)}/history`, { params }));

export const setCardAccount = (
    payload: UserPayload,
    slug: ProviderSlug,
    body: CardAccountPayload
) =>
    request<{ cardAccount: CardAccount; chart?: ChartResponse | null }>(() =>
        ApiClient.post(`${base(payload, 'corporate-cards')}/${slug}/account`, body)
    );
