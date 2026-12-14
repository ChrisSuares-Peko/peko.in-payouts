import { act, renderHook } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { doWalletPayment } from '../../api/index';
import usePaymentApi from '../../hooks/usePaymentApi';

vi.mock('@src/slices/apiSlice', () => ({ showToast: vi.fn() }));
vi.mock('@src/slices/userSlice', () => ({
    setUserInfo: vi.fn((payload: unknown) => ({ type: 'user/set', payload })),
}));
vi.mock('@cashfreepayments/cashfree-js', () => ({ load: vi.fn() }));
vi.mock('../../api/index', () => ({
    createPaymentLink: vi.fn(),
    doWalletPayment: vi.fn(),
    createPGTransaction: vi.fn(),
    createSubscriptionOrderFromPayments: vi.fn(),
    completePGPayment: vi.fn(),
    initiateCCavenuePayment: vi.fn(),
}));
vi.mock('../../../plans/api', () => ({
    postApplyCoupon: vi.fn(),
    getSubscriptionPricing: vi.fn(),
}));
vi.mock('../../../CorporateTravel/store/visaSlice', () => ({ setVisaOrderNumber: vi.fn() }));

const mockDispatch = vi.fn();
vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
    useAppSelector: vi.fn(),
}));
vi.mock('react-router-dom', () => ({ useNavigate: vi.fn() }));

const renderApi = () =>
    renderHook(() => usePaymentApi({ setCheckoutJsInstance: vi.fn(), checkoutJsInstance: null }));

const givenPayment = (over: Record<string, unknown> = {}) =>
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({
            reducer: {
                auth: { id: 1, role: 'corporate' },
                user: { user: { balance: 1000 } },
                payment: {
                    payload: {
                        accessKey: 'bbps_utility_electricity',
                        amount: 100,
                        billerId: 'B1',
                    },
                    totalAmount: 100,
                    url: 'payment/electricity/payment',
                    billSummary: [],
                    ...over,
                },
                airline: { searchInitiatedAt: null },
            },
        })
    );

describe('usePaymentApi: Postpaid', () => {
    const navigate = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        (useNavigate as unknown as Mock).mockReturnValue(navigate);
        givenPayment();
    });

    it('posts the payload with the Postpaid mode and key, then opens the success page', async () => {
        (doWalletPayment as Mock).mockResolvedValue({
            corporateTxnId: 123,
            corporateFinalBalance: '1001.00',
        });
        const { result } = renderApi();

        let outcome;
        await act(async () => {
            outcome = await result.current.handlePostpaidPaymentRequest('key-1234-5678');
        });

        expect(outcome).toEqual({ ok: true });
        expect(doWalletPayment).toHaveBeenCalledWith(
            expect.objectContaining({
                accessKey: 'bbps_utility_electricity',
                amount: 100,
                paymentMode: 'POSTPAID',
                idempotencyKey: 'key-1234-5678',
                url: 'payment/electricity/payment',
                userId: 1,
                userType: 'corporate',
            }),
            expect.any(Function)
        );
        expect(navigate).toHaveBeenCalledWith('payment-success?status=success&transactionId=123');
        expect(result.current.isLoading).toBe(false);
    });

    it('hands back the refusal reason instead of navigating', async () => {
        (doWalletPayment as Mock).mockImplementation(async (_payload, onError) => {
            onError({
                status: false,
                message: 'Not enough credit',
                responseCode: '001',
                data: { reason: 'INSUFFICIENT_CREDIT' },
            });
            return false;
        });
        const { result } = renderApi();

        let outcome;
        await act(async () => {
            outcome = await result.current.handlePostpaidPaymentRequest('key-1234-5678');
        });

        expect(outcome).toEqual({
            ok: false,
            reason: 'INSUFFICIENT_CREDIT',
            message: 'Not enough credit',
        });
        expect(navigate).not.toHaveBeenCalled();
    });

    it('sends an awaited payment to the pending page', async () => {
        (doWalletPayment as Mock).mockResolvedValue({
            pending: true,
            corporateTxnId: 124,
            details: { message: 'Payment is being processed.' },
        });
        const { result } = renderApi();

        await act(async () => {
            await result.current.handlePostpaidPaymentRequest('key-1234-5678');
        });

        expect(navigate).toHaveBeenCalledWith(
            'payment-pending',
            expect.objectContaining({
                state: expect.objectContaining({ corporateTxnId: 124, paymentMode: 'POSTPAID' }),
            })
        );
    });

    it('posts to the shared Postpaid route with the total the gateway would charge', async () => {
        givenPayment({
            payload: { accessKey: 'corporate_cards', amount: 500, pgAmount: 500 },
            totalAmount: 590,
            url: null,
            postpaidUrl: 'payment-gateway/postpaid-payments/payment',
        });
        (doWalletPayment as Mock).mockResolvedValue({ corporateTxnId: 125 });
        const { result } = renderApi();

        await act(async () => {
            await result.current.handlePostpaidPaymentRequest('key-1234-5678');
        });

        expect(doWalletPayment).toHaveBeenCalledWith(
            expect.objectContaining({
                url: 'payment-gateway/postpaid-payments/payment',
                accessKey: 'corporate_cards',
                amount: 500,
                pgAmount: 590,
                paymentMode: 'POSTPAID',
            }),
            expect.any(Function)
        );
        expect(navigate).toHaveBeenCalledWith('payment-success?status=success&transactionId=125');
    });

    it('sends the repriced total as both amounts for a Peko Commerce plan, as the gateway does', async () => {
        givenPayment({
            payload: {
                accessKey: 'ecommerce_store',
                amount: '1180',
                pgAmount: '1180',
                isEcommerceSubscription: true,
                isSubscription: true,
            },
            totalAmount: 1062,
            url: '',
            postpaidUrl: 'payment-gateway/postpaid-payments/payment',
            successPath: '/ecommerce/payment-success',
        });
        (doWalletPayment as Mock).mockResolvedValue({ corporateTxnId: 126 });
        const { result } = renderApi();

        await act(async () => {
            await result.current.handlePostpaidPaymentRequest('key-1234-5678');
        });

        expect(doWalletPayment).toHaveBeenCalledWith(
            expect.objectContaining({
                amount: 1062,
                pgAmount: 1062,
                isEcommerceSubscription: true,
            }),
            expect.any(Function)
        );
        expect(navigate).toHaveBeenCalledWith(
            '/ecommerce/payment-success?status=success&transactionId=126'
        );
    });

    it('leaves the amounts of a service’s own wallet route as they are', async () => {
        (doWalletPayment as Mock).mockResolvedValue({ corporateTxnId: 127 });
        const { result } = renderApi();

        await act(async () => {
            await result.current.handlePostpaidPaymentRequest('key-1234-5678');
        });

        const [sent] = (doWalletPayment as Mock).mock.calls[0];
        expect(sent.amount).toBe(100);
        expect(sent).not.toHaveProperty('pgAmount');
    });

    it('refuses without a request when the purchase has no route Postpaid can use', async () => {
        givenPayment({ url: null, postpaidUrl: null });
        const { result } = renderApi();

        let outcome;
        await act(async () => {
            outcome = await result.current.handlePostpaidPaymentRequest('key-1234-5678');
        });

        expect(outcome).toEqual({ ok: false, reason: 'INVALID_AMOUNT' });
        expect(doWalletPayment).not.toHaveBeenCalled();
    });

    it('opens the eSIM batch result for a bulk purchase', async () => {
        givenPayment({
            payload: { accessKey: 'esim', amount: 200, quantity: 2 },
            url: 'payment-gateway/wallet-payments/payment',
        });
        (doWalletPayment as Mock).mockResolvedValue({ bulkPaymentData: [{ corporateTxnId: 1 }] });
        const { result } = renderApi();

        await act(async () => {
            await result.current.handlePostpaidPaymentRequest('key-1234-5678');
        });

        expect(navigate).toHaveBeenCalledWith(
            expect.stringContaining('payment-success?status=success&bulkPaymentData=')
        );
        expect(navigate.mock.calls[0][0]).toContain('&serviceName=esim');
    });
});
