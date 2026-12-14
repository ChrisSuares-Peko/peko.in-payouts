import { load } from '@cashfreepayments/cashfree-js';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    setPostpaidAutopay,
    startPostpaidMandate,
    submitPostpaidPayment,
} from '../../api/postpaidApi';
import useAutopaySetup from '../../hooks/useAutopaySetup';
import useSubmitPayment from '../../hooks/useSubmitPayment';

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));
vi.mock('@src/slices/apiSlice', () => ({
    showToast: vi.fn((payload: any) => ({ type: 'toast/show', payload })),
}));
vi.mock('@src/config-global', () => ({ ENV: 'staging' }));
vi.mock('@cashfreepayments/cashfree-js', () => ({ load: vi.fn() }));
vi.mock('../../api/postpaidApi', () => ({
    submitPostpaidPayment: vi.fn(),
    startPostpaidMandate: vi.fn(),
    setPostpaidAutopay: vi.fn(),
}));

const ctx = { userType: 'corporate', userId: 11 };
const dispatch = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'corporate', id: 11 } } })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(dispatch);
});

describe('useSubmitPayment', () => {
    it('submits the transfer, toasts and reports back', async () => {
        (submitPostpaidPayment as unknown as Mock).mockResolvedValue({ id: '31' });
        const onDone = vi.fn();
        const { result } = renderHook(() => useSubmitPayment({ onDone }));

        let ok = false;
        await act(async () => {
            ok = await result.current.submit({ amount: 10, reference: 'UTR1', note: '' });
        });

        expect(ok).toBe(true);
        expect(submitPostpaidPayment).toHaveBeenCalledWith(ctx, {
            amount: 10,
            reference: 'UTR1',
            note: '',
        });
        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({ payload: expect.objectContaining({ variant: 'success' }) })
        );
        expect(onDone).toHaveBeenCalledWith({ id: '31' });
        expect(result.current.isSubmitting).toBe(false);
    });

    it('returns false without a toast when the call fails', async () => {
        (submitPostpaidPayment as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => useSubmitPayment());

        let ok = true;
        await act(async () => {
            ok = await result.current.submit({ amount: 10, reference: 'UTR1', note: '' });
        });

        expect(ok).toBe(false);
        expect(dispatch).not.toHaveBeenCalled();
    });
});

describe('useAutopaySetup', () => {
    it('switches autopay and refetches', async () => {
        (setPostpaidAutopay as unknown as Mock).mockResolvedValue({
            autopayEnabled: true,
            paymentMethod: 'autopay',
        });
        const onChanged = vi.fn();
        const { result } = renderHook(() => useAutopaySetup({ onChanged }));

        await act(async () => {
            await result.current.setAutopay(true);
        });

        expect(setPostpaidAutopay).toHaveBeenCalledWith(ctx, true);
        expect(onChanged).toHaveBeenCalled();
    });

    it('starts the mandate and opens the Cashfree subscription checkout in sandbox', async () => {
        (startPostpaidMandate as unknown as Mock).mockResolvedValue({
            subscriptionId: 'PPM-7-1',
            sessionId: 'sess',
            status: 'INITIALIZED',
        });
        const subscriptionsCheckout = vi.fn().mockResolvedValue(undefined);
        (load as unknown as Mock).mockResolvedValue({ subscriptionsCheckout });
        const { result } = renderHook(() => useAutopaySetup());

        let ok = false;
        await act(async () => {
            ok = await result.current.startMandate();
        });

        expect(ok).toBe(true);
        expect(load).toHaveBeenCalledWith({ mode: 'sandbox' });
        expect(subscriptionsCheckout).toHaveBeenCalledWith({ subsSessionId: 'sess' });
        expect(result.current.isBusy).toBe(false);
    });

    it('stops when the mandate could not be started', async () => {
        (startPostpaidMandate as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => useAutopaySetup());

        let ok = true;
        await act(async () => {
            ok = await result.current.startMandate();
        });

        expect(ok).toBe(false);
        expect(load).not.toHaveBeenCalled();
    });
});
