import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import {
    connectProvider,
    exportRows,
    getHistory,
    getOverview,
    getTransactions,
    retryExport,
    setCardAccount,
    syncChart,
} from '../../../accountingExport/api/accountingExport';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const payload = { userId: 7, userType: 'corporate' };
const base = 'corporate/7/others/accounting-export';

beforeEach(() => vi.clearAllMocks());

describe('accounting export api', () => {
    it('reads the overview and returns its data', async () => {
        (ApiClient.get as any).mockResolvedValue({
            data: { access: { included: true, limit: null, used: 0, remaining: null } },
        });

        await expect(getOverview(payload)).resolves.toEqual({
            access: { included: true, limit: null, used: 0, remaining: null },
        });
        expect(ApiClient.get).toHaveBeenCalledWith(`${base}/overview`);
    });

    it('starts a connection and syncs the chart for a provider', async () => {
        (ApiClient.post as any).mockResolvedValue({
            data: { authorizeUrl: 'https://accounts.zoho.in/oauth' },
        });

        await expect(connectProvider(payload, 'zoho-books')).resolves.toEqual({
            authorizeUrl: 'https://accounts.zoho.in/oauth',
        });
        expect(ApiClient.post).toHaveBeenCalledWith(`${base}/zoho-books/connect`, {});

        await syncChart(payload, 'zoho-books');
        expect(ApiClient.post).toHaveBeenLastCalledWith(`${base}/zoho-books/chart/sync`, {});
    });

    it('passes listing filters as query params', async () => {
        (ApiClient.get as any).mockResolvedValue({ data: { rows: [] } });
        const query = {
            from: '2026-10-01',
            to: '2026-10-31',
            bucket: 'READY' as const,
            page: 2,
            itemsPerPage: 25,
            search: 'dth',
        };

        await getTransactions(payload, query);

        expect(ApiClient.get).toHaveBeenCalledWith(`${base}/transactions`, { params: query });
    });

    it('posts export items, retry entries and history params', async () => {
        (ApiClient.post as any).mockResolvedValue({ data: { batchId: 'b1', results: [] } });
        (ApiClient.get as any).mockResolvedValue({ data: { rows: [], count: 0 } });
        const items = [
            {
                rowKey: 'ORDER:1:SERVICE',
                sourceType: 'ORDER' as const,
                corporateTxnId: '1',
                kind: 'SERVICE' as const,
                mapping: {
                    debitAccountId: 'a',
                    creditAccountId: 'b',
                    vendorId: null,
                    taxId: null,
                    gstTreatment: 'business_none' as const,
                    sourceOfSupply: '29',
                    destinationOfSupply: '29',
                    hsnOrSac: null,
                    gstin: null,
                    reverseCharge: false,
                    description: 'x',
                },
                saveAsRule: true,
            },
        ];

        await expect(exportRows(payload, 'zoho-books', items)).resolves.toEqual({
            batchId: 'b1',
            results: [],
        });
        expect(ApiClient.post).toHaveBeenCalledWith(`${base}/zoho-books/export`, { items });

        const entries = [{ corporateTxnId: '1', kind: 'PLATFORM_FEE' as const }];
        await retryExport(payload, 'zoho-books', entries);
        expect(ApiClient.post).toHaveBeenLastCalledWith(`${base}/zoho-books/export/retry`, {
            entries,
        });

        await getHistory(payload, { page: 1, itemsPerPage: 10 });
        expect(ApiClient.get).toHaveBeenCalledWith(`${base}/history`, {
            params: { page: 1, itemsPerPage: 10 },
        });
    });

    it('returns false when the request fails', async () => {
        (ApiClient.get as any).mockRejectedValue(new Error('403'));

        await expect(getOverview(payload)).resolves.toBe(false);
    });
});

describe('corporate cards scope', () => {
    const cardBase = `${base}/corporate-cards`;

    it('routes the overview, listing, export, retry and history to the card endpoints', async () => {
        (ApiClient.get as any).mockResolvedValue({ data: { rows: [] } });
        (ApiClient.post as any).mockResolvedValue({ data: { batchId: 'b', results: [] } });

        await getOverview(payload, 'corporate-cards');
        expect(ApiClient.get).toHaveBeenLastCalledWith(`${cardBase}/overview`);

        const query = {
            from: '2026-11-01',
            to: '2026-11-30',
            bucket: 'ALL' as const,
            page: 1,
            itemsPerPage: 25,
            cardLast4: '1234',
            userId: '42',
        };
        await getTransactions(payload, query, 'corporate-cards');
        expect(ApiClient.get).toHaveBeenLastCalledWith(`${cardBase}/transactions`, {
            params: query,
        });

        const items = [
            {
                rowKey: 'CARD:CC000009:CARD_SPEND',
                sourceType: 'CARD' as const,
                corporateTxnId: 'CC000009',
                kind: 'CARD_SPEND' as const,
                mapping: {
                    accountId: '6210',
                    vendorId: null,
                    taxId: null,
                    gstTreatment: 'business_none' as const,
                    sourceOfSupply: null,
                    destinationOfSupply: '29',
                    hsnOrSac: null,
                    gstin: null,
                    reverseCharge: false,
                    description: 'x',
                },
                saveAsRule: true,
            },
        ];
        await exportRows(payload, 'zoho-books', items, 'corporate-cards');
        expect(ApiClient.post).toHaveBeenLastCalledWith(`${cardBase}/zoho-books/export`, { items });

        const entries = [{ corporateTxnId: 'CC000009', kind: 'CARD_SPEND' as const }];
        await retryExport(payload, 'zoho-books', entries, 'corporate-cards');
        expect(ApiClient.post).toHaveBeenLastCalledWith(`${cardBase}/zoho-books/export/retry`, {
            entries,
        });

        await getHistory(payload, { page: 1, itemsPerPage: 10 }, 'corporate-cards');
        expect(ApiClient.get).toHaveBeenLastCalledWith(`${cardBase}/history`, {
            params: { page: 1, itemsPerPage: 10 },
        });
    });

    it('tells the backend where to return after the consent and keeps the reports call as it was', async () => {
        (ApiClient.post as any).mockResolvedValue({ data: { authorizeUrl: 'u' } });

        await connectProvider(payload, 'zoho-books', 'corporate-cards');
        expect(ApiClient.post).toHaveBeenLastCalledWith(`${base}/zoho-books/connect`, {
            returnTo: 'corporate-cards',
        });

        await connectProvider(payload, 'zoho-books', 'reports');
        expect(ApiClient.post).toHaveBeenLastCalledWith(`${base}/zoho-books/connect`, {});
    });

    it('sets the card account by id or by creating one', async () => {
        (ApiClient.post as any).mockResolvedValue({
            data: { cardAccount: { id: '1150', name: 'Peko Corporate Card' } },
        });

        await expect(setCardAccount(payload, 'zoho-books', { accountId: '1150' })).resolves.toEqual(
            {
                cardAccount: { id: '1150', name: 'Peko Corporate Card' },
            }
        );
        expect(ApiClient.post).toHaveBeenLastCalledWith(`${cardBase}/zoho-books/account`, {
            accountId: '1150',
        });

        await setCardAccount(payload, 'zoho-books', { create: { name: 'Peko Corporate Card' } });
        expect(ApiClient.post).toHaveBeenLastCalledWith(`${cardBase}/zoho-books/account`, {
            create: { name: 'Peko Corporate Card' },
        });
    });
});
