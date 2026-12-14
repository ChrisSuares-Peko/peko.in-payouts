import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import {
    downloadAllTransactionDocument,
    exportAllTransactions,
    getAllTransactions,
    toQuery,
} from '../../allTransactions/api';
import { AllTransactionFilters } from '../../allTransactions/types';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn() },
}));

const payload = { userId: 7, userType: 'corporate' };
const base = 'corporate/7/others/transactions/all';

const FILTERS: AllTransactionFilters = {
    from: '2026-10-01',
    to: '2026-11-01',
    searchText: 'air',
    category: 'subscription',
    filter: 'FAILED',
    sort: 'ASC',
    sortField: 'amountInINR',
    page: 2,
    itemsPerPage: 10,
};

const paramsOf = () => (ApiClient.get as any).mock.calls[0][1].params;

beforeEach(() => vi.clearAllMocks());

describe('toQuery', () => {
    it('sends the scope choices as the type and a service category as categoryName', () => {
        expect(toQuery({ ...FILTERS, category: 'all' })).toMatchObject({ type: 'all' });
        expect(toQuery({ ...FILTERS, category: '' })).toMatchObject({ type: 'all' });
        expect(toQuery({ ...FILTERS, category: 'service' })).toMatchObject({ type: 'service' });
        expect(toQuery({ ...FILTERS, category: 'subscription' })).toMatchObject({
            type: 'subscription',
        });
        expect(toQuery({ ...FILTERS, category: 'Travel' })).toMatchObject({
            type: 'all',
            categoryName: 'Travel',
        });
        expect(toQuery({ ...FILTERS, category: 'all' })).not.toHaveProperty('categoryName');
    });

    it('leaves empty choices out and drops the paging for an export', () => {
        const query = toQuery(
            { ...FILTERS, searchText: '', filter: '', sort: '', sortField: '' },
            { paged: false }
        );

        expect(query).toEqual({ from: '2026-10-01', to: '2026-11-01', type: 'subscription' });
    });
});

describe('all transactions api', () => {
    it('lists a page with the filters mapped to the query', async () => {
        const page = { entries: [], recordsTotal: 0, page: 2, itemsPerPage: 10 };
        (ApiClient.get as any).mockResolvedValue({ data: page });

        await expect(getAllTransactions({ ...payload, ...FILTERS })).resolves.toEqual(page);
        expect(ApiClient.get).toHaveBeenCalledWith(base, { params: expect.any(Object) });
        expect(paramsOf()).toEqual({
            from: '2026-10-01',
            to: '2026-11-01',
            searchText: 'air',
            type: 'subscription',
            status: 'FAILED',
            sort: 'ASC',
            sortField: 'amountInINR',
            page: 2,
            itemsPerPage: 10,
        });
    });

    it('answers false when the list cannot be read', async () => {
        (ApiClient.get as any).mockRejectedValue(new Error('down'));

        await expect(getAllTransactions({ ...payload, ...FILTERS })).resolves.toBe(false);
    });

    it('exports the filtered list as a file, without the paging', async () => {
        const blob = new Blob(['x']);
        (ApiClient.get as any).mockResolvedValue(blob);

        await expect(
            exportAllTransactions({ ...payload, format: 'csv', ...FILTERS, category: 'Travel' })
        ).resolves.toBe(blob);
        expect(ApiClient.get).toHaveBeenCalledWith(`${base}/export/csv`, {
            params: {
                from: '2026-10-01',
                to: '2026-11-01',
                searchText: 'air',
                type: 'all',
                categoryName: 'Travel',
                status: 'FAILED',
                sort: 'ASC',
                sortField: 'amountInINR',
            },
            responseType: 'blob',
        });
    });

    it('answers false when the export fails', async () => {
        (ApiClient.get as any).mockRejectedValue(new Error('422'));

        await expect(
            exportAllTransactions({ ...payload, format: 'pdf', ...FILTERS })
        ).resolves.toBe(false);
    });

    it('downloads a document through the download path shared with the Transactions tab', async () => {
        const pdf = { pdfBuffer: { data: [0x25] }, label: 'Invoice' };
        (ApiClient.get as any).mockResolvedValue({ data: pdf });

        await expect(
            downloadAllTransactionDocument({
                ...payload,
                corporateTxnId: '1787561688848',
                document: 'invoice',
            })
        ).resolves.toEqual(pdf);
        expect(ApiClient.get).toHaveBeenCalledWith(
            'corporate/7/others/transactions/download/1787561688848/invoice'
        );
    });

    it('answers false when a document cannot be downloaded', async () => {
        (ApiClient.get as any).mockRejectedValue(new Error('404'));

        await expect(
            downloadAllTransactionDocument({
                ...payload,
                corporateTxnId: '1787561688848',
                document: 'receipt',
            })
        ).resolves.toBe(false);
    });
});
