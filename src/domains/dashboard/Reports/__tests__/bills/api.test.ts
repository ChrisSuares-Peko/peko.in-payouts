import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { downloadBill, exportBills, getBills } from '../../bills/api';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn() },
}));

const payload = { userId: 7, userType: 'corporate' };
const base = 'corporate/7/others/transactions/bills';
const filters = {
    from: '2026-10-01',
    to: '2026-11-01',
    searchText: 'PI-26',
    page: 2,
    itemsPerPage: 10,
};

beforeEach(() => vi.clearAllMocks());

describe('bills api', () => {
    it('lists the bills page with the filters as query parameters', async () => {
        const page = { entries: [], recordsTotal: 0, page: 2, itemsPerPage: 10 };
        (ApiClient.get as any).mockResolvedValue({ data: page });

        await expect(getBills({ ...payload, ...filters })).resolves.toEqual(page);
        expect(ApiClient.get).toHaveBeenCalledWith(base, { params: filters });
    });

    it('answers false when the list cannot be read', async () => {
        (ApiClient.get as any).mockRejectedValue(new Error('down'));

        await expect(getBills({ ...payload, ...filters })).resolves.toBe(false);
    });

    it.each([
        ['fullInvoice', 'invoice'],
        ['pekoInvoice', 'peko-invoice'],
    ] as const)('downloads the %s from its own path', async (document, path) => {
        const pdf = { pdfBuffer: { data: [0x25] }, label: 'Invoice' };
        (ApiClient.get as any).mockResolvedValue({ data: pdf });

        await expect(downloadBill({ ...payload, orderId: 12, document })).resolves.toEqual(pdf);
        expect(ApiClient.get).toHaveBeenCalledWith(`${base}/12/${path}`);
    });

    it('answers false when a bill cannot be downloaded', async () => {
        (ApiClient.get as any).mockRejectedValue(new Error('404'));

        await expect(
            downloadBill({ ...payload, orderId: 12, document: 'fullInvoice' })
        ).resolves.toBe(false);
    });

    it('exports the filtered list as a file, without the paging', async () => {
        const blob = new Blob(['x']);
        (ApiClient.get as any).mockResolvedValue(blob);

        await expect(
            exportBills({
                ...payload,
                format: 'excel',
                from: '2026-10-01',
                to: '2026-11-01',
                searchText: '',
            })
        ).resolves.toBe(blob);
        expect(ApiClient.get).toHaveBeenCalledWith(`${base}/export/excel`, {
            params: { from: '2026-10-01', to: '2026-11-01', searchText: undefined },
            responseType: 'blob',
        });
    });

    it('answers false when the export fails', async () => {
        (ApiClient.get as any).mockRejectedValue(new Error('422'));

        await expect(
            exportBills({
                ...payload,
                format: 'pdf',
                from: '2026-10-01',
                to: '2026-11-01',
                searchText: '',
            })
        ).resolves.toBe(false);
    });
});
