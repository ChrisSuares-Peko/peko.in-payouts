import { renderHook, act } from '@testing-library/react';
import { vi, describe, it, beforeEach, expect } from 'vitest';

import { createPaymentLinkV2 } from '@domains/dashboard/paymentLinks/api';
import { useAppSelector } from '@src/hooks/store';

import useSendPaymentLink from '../../../hooks/collectPayment/useSendPaymentLink';

vi.mock('@domains/dashboard/paymentLinks/api', () => ({ createPaymentLinkV2: vi.fn() }));
vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn() }));

const values = { amount: '500', customerName: 'Acme', customerPhone: '9876543210' };

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as any).mockReturnValue({ id: 'u', role: 'merchant' });
});

describe('useSendPaymentLink', () => {
    it('creates an invoice payment link and hands back the link and its expiry', async () => {
        (createPaymentLinkV2 as any).mockResolvedValueOnce({
            paymentLink: 'https://rzp.io/i/abc',
            expiresAt: '2026-12-31T18:29:59.000Z',
        });
        const onSuccess = vi.fn();

        const { result } = renderHook(() => useSendPaymentLink('42'));

        await act(async () => {
            await result.current.generatePaymentLink(values, onSuccess);
        });

        expect(createPaymentLinkV2).toHaveBeenCalledWith({
            userId: 'u',
            userType: 'merchant',
            type: 'standard',
            accessKey: 'invoice',
            invoiceId: '42',
            amount: 500,
            customerPhone: '9876543210',
            purpose_message: 'Invoice payment',
            customerName: 'Acme',
        });
        expect(onSuccess).toHaveBeenCalledWith(
            values,
            'https://rzp.io/i/abc',
            '2026-12-31T18:29:59.000Z'
        );
        expect(result.current.isLoading).toBe(false);
    });

    it('sends a numeric document id as a string', async () => {
        (createPaymentLinkV2 as any).mockResolvedValueOnce({ paymentLink: 'x', expiresAt: null });

        const { result } = renderHook(() => useSendPaymentLink(42 as unknown as string));

        await act(async () => {
            await result.current.generatePaymentLink(values, vi.fn());
        });

        expect(createPaymentLinkV2).toHaveBeenCalledWith(
            expect.objectContaining({ invoiceId: '42' })
        );
    });

    it('passes no expiry when the link has none', async () => {
        (createPaymentLinkV2 as any).mockResolvedValueOnce({ paymentLink: 'x', expiresAt: null });
        const onSuccess = vi.fn();

        const { result } = renderHook(() => useSendPaymentLink('42'));

        await act(async () => {
            await result.current.generatePaymentLink(values, onSuccess);
        });

        expect(onSuccess).toHaveBeenCalledWith(values, 'x', undefined);
    });

    it('trims the customer fields and leaves out a blank name', async () => {
        (createPaymentLinkV2 as any).mockResolvedValueOnce({ paymentLink: 'x', expiresAt: null });

        const { result } = renderHook(() => useSendPaymentLink('42'));

        await act(async () => {
            await result.current.generatePaymentLink(
                { amount: '1', customerName: '   ', customerPhone: ' 9876543210 ' },
                vi.fn()
            );
        });

        const payload = (createPaymentLinkV2 as any).mock.calls[0][0];
        expect(payload.customerPhone).toBe('9876543210');
        expect(payload).not.toHaveProperty('customerName');
    });

    it('does not report success when the link could not be created', async () => {
        (createPaymentLinkV2 as any).mockResolvedValueOnce(false);
        const onSuccess = vi.fn();

        const { result } = renderHook(() => useSendPaymentLink('42'));

        await act(async () => {
            await result.current.generatePaymentLink(values, onSuccess);
        });

        expect(onSuccess).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
    });
});
