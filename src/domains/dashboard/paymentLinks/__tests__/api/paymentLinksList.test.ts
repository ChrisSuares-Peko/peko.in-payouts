import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { getPaymentLinkListFilters, getPaymentLinksList } from '../../api';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn() },
}));

const USER = { userType: 'corporate', userId: 12 };
const BASE = 'corporate/12/payment/payment-links/v2';

describe('payment links list API', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('asks for the zero-based page the server pages by, with no empty filters', async () => {
        const data = { count: 0, page: 0, limit: 10, rows: [] };
        (ApiClient.get as Mock).mockResolvedValue({ data });

        await expect(getPaymentLinksList({ ...USER, page: 1, limit: 10 })).resolves.toEqual(data);

        expect(ApiClient.get).toHaveBeenCalledWith(BASE, { params: { page: 0, limit: 10 } });
    });

    it('sends every filter that is set', async () => {
        (ApiClient.get as Mock).mockResolvedValue({ data: { count: 0, rows: [] } });

        await getPaymentLinksList({
            ...USER,
            page: 3,
            limit: 10,
            status: 'ACTIVE',
            type: 'upi',
            search: 'PYT_TXN00',
            startDate: '2026-11-30T18:30:00.000Z',
            endDate: '2026-12-07T18:29:59.999Z',
        });

        expect(ApiClient.get).toHaveBeenCalledWith(BASE, {
            params: {
                page: 2,
                limit: 10,
                status: 'ACTIVE',
                type: 'upi',
                search: 'PYT_TXN00',
                startDate: '2026-11-30T18:30:00.000Z',
                endDate: '2026-12-07T18:29:59.999Z',
            },
        });
    });

    it('drops a date range that has only one end', async () => {
        (ApiClient.get as Mock).mockResolvedValue({ data: { count: 0, rows: [] } });

        await getPaymentLinksList({
            ...USER,
            page: 1,
            limit: 10,
            startDate: '2026-11-30T18:30:00.000Z',
        });

        expect(ApiClient.get).toHaveBeenCalledWith(BASE, { params: { page: 0, limit: 10 } });
    });

    it('returns false when the list request fails', async () => {
        (ApiClient.get as Mock).mockRejectedValue(new Error('boom'));

        await expect(getPaymentLinksList({ ...USER, page: 1, limit: 10 })).resolves.toBe(false);
    });

    it('fetches the filter options from the server', async () => {
        const data = { statuses: [{ value: 'ACTIVE', label: 'Active' }], types: [] };
        (ApiClient.get as Mock).mockResolvedValue({ data });

        await expect(getPaymentLinkListFilters(USER)).resolves.toEqual(data);

        expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/filters`);
    });

    it('returns false when the filter options cannot be loaded', async () => {
        (ApiClient.get as Mock).mockRejectedValue(new Error('boom'));

        await expect(getPaymentLinkListFilters(USER)).resolves.toBe(false);
    });
});
