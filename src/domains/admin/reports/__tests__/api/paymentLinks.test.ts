import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { getAllPaymentLinksOrders, getPaymentLinkStatusOptionsApi } from '../../api/paymentLinks';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn() },
}));

describe('payment links report API', () => {
    beforeEach(() => vi.clearAllMocks());

    it('asks the report for its status choices', async () => {
        const options = [{ value: 'paid', label: 'Paid' }];
        (ApiClient.get as any).mockResolvedValue({ data: options });

        const result = await getPaymentLinkStatusOptionsApi({ userId: 7, userType: 'system_user' });

        expect(ApiClient.get).toHaveBeenCalledWith(
            'system_user/7/others/reports/payment-links-orders/statuses'
        );
        expect(result).toEqual(options);
    });

    it('reports a failed status request as false', async () => {
        (ApiClient.get as any).mockRejectedValue(new Error('500'));

        expect(await getPaymentLinkStatusOptionsApi({ userId: 7, userType: 'system_user' })).toBe(
            false
        );
    });

    it('sends the chosen dates and status choice with the list request', async () => {
        (ApiClient.get as any).mockResolvedValue({ data: { recordsTotal: 0, data: [] } });

        await getAllPaymentLinksOrders({
            userId: 7,
            userType: 'system_user',
            from: '2026-11-10',
            to: '2026-12-10',
            category: 'partially_paid',
            page: 1,
            itemsPerPage: 10,
        } as any);

        expect(ApiClient.get).toHaveBeenCalledWith(
            'system_user/7/others/reports/payment-links-orders',
            {
                params: expect.objectContaining({
                    from: '2026-11-10',
                    to: '2026-12-10',
                    status: 'partially_paid',
                }),
            }
        );
    });
});
