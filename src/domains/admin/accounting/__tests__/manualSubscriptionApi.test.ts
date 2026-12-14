import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import {
    getManualSubscriptionPackages,
    getManualSubscriptionQuote,
    recordManualSubscription,
} from '../api/manualSubscription';

vi.mock('@src/services/config', () => ({ ApiClient: { get: vi.fn(), post: vi.fn() } }));

const USER = { userType: 'system_user', userId: 7 };

const QUOTE_PARAMS = {
    credentialId: '99',
    packageId: '5',
    billingType: 'ANNUALLY' as const,
    quantity: 2,
    startDate: '2026-11-10',
};

beforeEach(() => {
    vi.clearAllMocks();
});

describe('manual subscription requests', () => {
    it('asks the payment gateway service for the plans a customer may buy', async () => {
        (ApiClient.get as any).mockResolvedValue({ data: { customer: {}, packages: [] } });

        const result = await getManualSubscriptionPackages({ ...USER, credentialId: '99' });

        const [url, config] = (ApiClient.get as any).mock.calls[0];
        expect(url).toBe('system_user/7/payment-gateway/subscription/manual/packages');
        expect(config.params).toEqual({ credentialId: '99' });
        expect(result).toEqual({ customer: {}, packages: [] });
    });

    it('asks for the price with the plan, the period, the periods and the start date, without a toast on refusal', async () => {
        (ApiClient.get as any).mockResolvedValue({ data: { total: 23597.64 } });

        const result = await getManualSubscriptionQuote({ ...USER, ...QUOTE_PARAMS });

        const [url, config] = (ApiClient.get as any).mock.calls[0];
        expect(url).toBe('system_user/7/payment-gateway/subscription/manual/quote');
        expect(config.params).toEqual(QUOTE_PARAMS);
        expect(config.skipErrorToast).toBe(true);
        expect(result).toEqual({ ok: true, quote: { total: 23597.64 } });
    });

    it('reports a plan the customer already holds as refused, with the message', async () => {
        (ApiClient.get as any).mockRejectedValue({
            response: { status: 409, data: { message: 'Already holds Peko Plus (Annually)' } },
        });

        expect(await getManualSubscriptionQuote({ ...USER, ...QUOTE_PARAMS })).toEqual({
            ok: false,
            refused: true,
            reason: 'Already holds Peko Plus (Annually)',
        });
    });

    it('records the subscription and hands back the new order', async () => {
        (ApiClient.post as any).mockResolvedValue({
            data: { corporateTxnId: '1799000000000', orderId: 41, subscriptionId: 9 },
        });

        const result = await recordManualSubscription({
            ...USER,
            ...QUOTE_PARAMS,
            paymentDate: '2026-11-09',
            bankReference: 'UTR123',
            totalAmount: 23597.64,
            taxableAmount: 19998,
        });

        const [url, body] = (ApiClient.post as any).mock.calls[0];
        expect(url).toBe('system_user/7/payment-gateway/subscription/manual');
        expect(body).toEqual({
            ...QUOTE_PARAMS,
            paymentDate: '2026-11-09',
            bankReference: 'UTR123',
            totalAmount: 23597.64,
            taxableAmount: 19998,
        });
        expect(result).toEqual({
            success: true,
            corporateTxnId: '1799000000000',
            orderId: 41,
            subscriptionId: 9,
        });
    });

    it('reports a refused record with its reason', async () => {
        (ApiClient.post as any).mockRejectedValue({
            response: { status: 400, data: { message: 'The amount is above the quote' } },
        });

        expect(
            await recordManualSubscription({
                ...USER,
                ...QUOTE_PARAMS,
                paymentDate: '2026-11-09',
                totalAmount: 1,
                taxableAmount: 1,
            })
        ).toEqual({ success: false, reason: 'The amount is above the quote' });
    });
});
