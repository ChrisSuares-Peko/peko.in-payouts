import { act, renderHook } from '@testing-library/react';
import dayjs from 'dayjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { FormState } from '../../components/createPaymentLink/CreatePaymentLinkModal.types';
import { useCreatePaymentLinkV2 } from '../../hooks/useCreatePaymentLinkV2';
import type { PaymentLinkType } from '../../types/paymentLinkTypes';
import { defaultForm } from '../../utils/data';

const mocks = vi.hoisted(() => ({ createPaymentLinkV2: vi.fn() }));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: unknown) => unknown) =>
        selector({ reducer: { auth: { role: 'corporate', id: 42 } } }),
}));
vi.mock('../../api', () => ({ createPaymentLinkV2: mocks.createPaymentLinkV2 }));

const submit = async (values: FormState, type: PaymentLinkType = 'standard') => {
    const { result } = renderHook(() => useCreatePaymentLinkV2());
    let response: unknown;
    await act(async () => {
        response = await result.current.createLinkV2(values, type);
    });
    return { response, result };
};

describe('useCreatePaymentLinkV2', () => {
    beforeEach(() => {
        mocks.createPaymentLinkV2.mockReset();
        mocks.createPaymentLinkV2.mockResolvedValue({ paymentLink: 'https://pay.example/l/1' });
    });

    it('sends only the fields the user filled, trimmed, as a standard payment link', async () => {
        const { response } = await submit({
            ...defaultForm,
            amount: '1500',
            customerPhone: ' 9876543210 ',
            customerName: '  ',
            customerEmail: ' a@b.com ',
            purposeMessage: '',
        });

        expect(response).toEqual({ paymentLink: 'https://pay.example/l/1' });
        expect(mocks.createPaymentLinkV2).toHaveBeenCalledWith({
            userId: 42,
            userType: 'corporate',
            type: 'standard',
            accessKey: 'payment_link',
            amount: 1500,
            customerPhone: '9876543210',
            customerEmail: 'a@b.com',
            notifySms: false,
            notifyEmail: false,
        });
    });

    it('creates a UPI payment link when asked for the upi type', async () => {
        await submit(
            {
                ...defaultForm,
                amount: '250',
                customerPhone: '9876543210',
                purposeMessage: ' Invoice 12 ',
            },
            'upi'
        );

        expect(mocks.createPaymentLinkV2).toHaveBeenCalledWith({
            userId: 42,
            userType: 'corporate',
            type: 'upi',
            accessKey: 'payment_link',
            amount: 250,
            customerPhone: '9876543210',
            purpose_message: 'Invoice 12',
            notifySms: false,
            notifyEmail: false,
        });
    });

    it('expires the link at the end of the chosen day', async () => {
        await submit({
            ...defaultForm,
            amount: '100',
            customerPhone: '9876543210',
            expiryDate: '2027-01-15',
        });

        expect(mocks.createPaymentLinkV2).toHaveBeenCalledWith(
            expect.objectContaining({
                expireBy: dayjs('2027-01-15').endOf('day').toISOString(),
            })
        );
    });

    it('sends partial payment settings only when partial payments are on', async () => {
        await submit({
            ...defaultForm,
            amount: '1000',
            customerPhone: '9876543210',
            acceptPartial: false,
            firstMinPartialAmount: '200',
        });
        expect(mocks.createPaymentLinkV2.mock.calls[0][0]).not.toHaveProperty('acceptPartial');
        expect(mocks.createPaymentLinkV2.mock.calls[0][0]).not.toHaveProperty(
            'firstMinPartialAmount'
        );

        await submit({
            ...defaultForm,
            amount: '1000',
            customerPhone: '9876543210',
            acceptPartial: true,
            firstMinPartialAmount: '200',
            notifySms: true,
        });
        expect(mocks.createPaymentLinkV2.mock.calls[1][0]).toMatchObject({
            acceptPartial: true,
            firstMinPartialAmount: 200,
            notifySms: true,
        });
    });

    it('returns false and clears loading when the API call fails', async () => {
        mocks.createPaymentLinkV2.mockResolvedValue(false);

        const { response, result } = await submit({
            ...defaultForm,
            amount: '100',
            customerPhone: '9876543210',
        });

        expect(response).toBe(false);
        expect(result.current.loading).toBe(false);
    });
});
