import { renderHook, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { createPaymentLinkV2 } from '@domains/dashboard/paymentLinks/api';

import useSendPaymentLink from '../../../hooks/collectPayment/useSendPaymentLink';

vi.mock('@domains/dashboard/paymentLinks/api', () => ({ createPaymentLinkV2: vi.fn() }));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(() => ({ id: 'user123', role: 'admin' })),
}));

const values = { amount: '100.50', customerName: 'Arshid', customerPhone: '9876543210' };

describe('useSendPaymentLink', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('creates an invoice payment link and hands back the link and its expiry', async () => {
        (createPaymentLinkV2 as Mock).mockResolvedValue({
            paymentLink: 'https://rzp.io/i/abc',
            expiresAt: '2026-12-31T18:29:59.000Z',
        });
        const onSuccess = vi.fn();

        const { result } = renderHook(() => useSendPaymentLink('7'));

        await act(async () => {
            await result.current.generatePaymentLink(values, onSuccess);
        });

        expect(createPaymentLinkV2).toHaveBeenCalledWith({
            userId: 'user123',
            userType: 'admin',
            type: 'standard',
            accessKey: 'invoice',
            invoiceId: '7',
            amount: 100.5,
            customerPhone: '9876543210',
            purpose_message: 'Invoice payment',
            customerName: 'Arshid',
        });
        expect(onSuccess).toHaveBeenCalledWith(
            values,
            'https://rzp.io/i/abc',
            '2026-12-31T18:29:59.000Z'
        );
    });

    it('passes no expiry when the link has none', async () => {
        (createPaymentLinkV2 as Mock).mockResolvedValue({ paymentLink: 'x', expiresAt: null });
        const onSuccess = vi.fn();

        const { result } = renderHook(() => useSendPaymentLink('7'));

        await act(async () => {
            await result.current.generatePaymentLink(values, onSuccess);
        });

        expect(onSuccess).toHaveBeenCalledWith(values, 'x', undefined);
    });

    it('leaves out a blank customer name', async () => {
        (createPaymentLinkV2 as Mock).mockResolvedValue({ paymentLink: 'x', expiresAt: null });

        const { result } = renderHook(() => useSendPaymentLink('7'));

        await act(async () => {
            await result.current.generatePaymentLink({ ...values, customerName: '  ' }, vi.fn());
        });

        expect((createPaymentLinkV2 as Mock).mock.calls[0][0]).not.toHaveProperty('customerName');
    });

    it('does not report success when the link could not be created', async () => {
        (createPaymentLinkV2 as Mock).mockResolvedValue(false);
        const onSuccess = vi.fn();

        const { result } = renderHook(() => useSendPaymentLink('7'));

        await act(async () => {
            await result.current.generatePaymentLink(values, onSuccess);
        });

        expect(onSuccess).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
    });
});
