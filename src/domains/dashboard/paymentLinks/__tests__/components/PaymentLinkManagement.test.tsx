import { fireEvent, render, screen, within } from '@testing-library/react';
import dayjs from 'dayjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PaymentLinkManagement from '../../components/PaymentLinkManagement';
import {
    buildPaymentLinkUpdate,
    toUpdatePaymentLinkFormState,
} from '../../components/UpdatePaymentLinkModal';
import type { PaymentLinkV2 } from '../../types/paymentLinkTypes';

const mocks = vi.hoisted(() => ({
    state: {} as Record<string, unknown>,
    notify: vi.fn(),
    update: vi.fn(),
    cancel: vi.fn(),
    refetch: vi.fn(),
}));

vi.mock('../../hooks/usePaymentLinkV2', () => ({
    default: () => ({
        isLoading: false,
        link: null,
        pendingAction: null,
        notify: mocks.notify,
        update: mocks.update,
        cancel: mocks.cancel,
        refetch: mocks.refetch,
        ...mocks.state,
    }),
}));

const buildLink = (overrides: Partial<PaymentLinkV2> = {}): PaymentLinkV2 => ({
    id: 11,
    transactionId: 'TXN11',
    referenceId: 'REF11',
    type: 'standard',
    status: 'PENDING',
    paymentLink: 'https://pay.example/l/11',
    amount: 1000,
    amountPaid: 0,
    currency: 'INR',
    purposeMessage: 'Invoice payment',
    customerName: 'Acme',
    customerPhone: '9876543210',
    customerEmail: 'a@b.com',
    acceptPartial: false,
    firstMinPartialAmount: null,
    reminderEnable: false,
    expiresAt: null,
    accessKey: 'payment_link',
    invoiceId: null,
    payments: [],
    createdAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
});

const button = (name: string) => screen.getByRole('button', { name: new RegExp(name) });

describe('PaymentLinkManagement', () => {
    beforeEach(() => {
        mocks.state = {};
        mocks.notify.mockReset().mockResolvedValue(true);
        mocks.update.mockReset().mockResolvedValue(true);
        mocks.cancel.mockReset().mockResolvedValue(true);
        mocks.refetch.mockReset().mockResolvedValue(undefined);
    });

    it('shows a skeleton while the link loads', () => {
        mocks.state = { isLoading: true };
        const { container } = render(<PaymentLinkManagement linkId={11} />);

        expect(container.querySelector('.ant-skeleton')).not.toBeNull();
        expect(screen.queryByText('Manage Payment Link')).not.toBeInTheDocument();
    });

    it('offers a retry when the link could not be loaded', () => {
        render(<PaymentLinkManagement linkId={11} />);

        expect(
            screen.getByText('We could not load the link details right now.')
        ).toBeInTheDocument();
        fireEvent.click(button('Try Again'));
        expect(mocks.refetch).toHaveBeenCalledTimes(1);
    });

    it('summarises an active link and sends it by SMS and email', () => {
        mocks.state = {
            link: buildLink({
                amountPaid: 250,
                acceptPartial: true,
                firstMinPartialAmount: 100,
                reminderEnable: true,
            }),
        };
        render(<PaymentLinkManagement linkId={11} />);

        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.getByText('Standard')).toBeInTheDocument();
        expect(screen.getByText('₹250 of ₹1,000')).toBeInTheDocument();
        expect(screen.getByText('No expiry')).toBeInTheDocument();
        expect(screen.getByText('On')).toBeInTheDocument();
        expect(screen.getByText('Allowed (first payment at least ₹100)')).toBeInTheDocument();

        fireEvent.click(button('Send SMS'));
        fireEvent.click(button('Send Email'));
        expect(mocks.notify).toHaveBeenNthCalledWith(1, 'sms');
        expect(mocks.notify).toHaveBeenNthCalledWith(2, 'email');
    });

    it('disables email when the link has no customer email', () => {
        mocks.state = { link: buildLink({ customerEmail: null }) };
        render(<PaymentLinkManagement linkId={11} />);

        expect(button('Send Email')).toBeDisabled();
        expect(button('Send SMS')).toBeEnabled();
    });

    it('cancels after confirmation and tells the page to refresh', async () => {
        mocks.state = { link: buildLink() };
        const onChanged = vi.fn();
        render(<PaymentLinkManagement linkId={11} onChanged={onChanged} />);

        fireEvent.click(button('Cancel Link'));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Cancel this payment link?')).toBeInTheDocument();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel Link' }));

        await vi.waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
        expect(mocks.cancel).toHaveBeenCalledTimes(1);
    });

    it('does not refresh the page when the cancel fails', async () => {
        mocks.cancel.mockResolvedValue(false);
        mocks.state = { link: buildLink() };
        const onChanged = vi.fn();
        render(<PaymentLinkManagement linkId={11} onChanged={onChanged} />);

        fireEvent.click(button('Cancel Link'));
        const dialog = await screen.findByRole('dialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel Link' }));

        await vi.waitFor(() => expect(mocks.cancel).toHaveBeenCalledTimes(1));
        expect(onChanged).not.toHaveBeenCalled();
    });

    it('blocks cancelling a partially paid link but still allows updates', () => {
        mocks.state = { link: buildLink({ status: 'PARTIALLY_PAID', acceptPartial: true }) };
        render(<PaymentLinkManagement linkId={11} />);

        expect(screen.getByText('Partially Paid')).toBeInTheDocument();
        expect(button('Cancel Link')).toBeDisabled();
        expect(button('Update Link')).toBeEnabled();
    });

    it.each([
        ['SUCCESS', 'paid'],
        ['CANCELLED', 'cancelled'],
        ['EXPIRED', 'expired'],
    ])('locks a %s link and hides its actions', (status, label) => {
        mocks.state = { link: buildLink({ status }) };
        render(<PaymentLinkManagement linkId={11} />);

        expect(
            screen.getByText(`This link is ${label} and can no longer be changed.`)
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Send SMS/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Cancel Link/ })).not.toBeInTheDocument();
    });

    it('lists the payments received on the link', () => {
        mocks.state = {
            link: buildLink({
                status: 'PARTIALLY_PAID',
                payments: [
                    {
                        paymentId: 'pay_1',
                        amount: 400,
                        status: 'captured',
                        method: 'netbanking',
                        paidAt: null,
                    },
                ],
            }),
        };
        render(<PaymentLinkManagement linkId={11} />);

        expect(screen.getByText('Payments Received')).toBeInTheDocument();
        expect(screen.getByText('₹400')).toBeInTheDocument();
        expect(screen.getByText('Net Banking')).toBeInTheDocument();
        expect(screen.getByText('Captured')).toBeInTheDocument();
    });

    it('saves a reminder change from the update modal and refreshes the page', async () => {
        mocks.state = { link: buildLink() };
        const onChanged = vi.fn();
        render(<PaymentLinkManagement linkId={11} onChanged={onChanged} />);

        fireEvent.click(button('Update Link'));
        const dialog = await screen.findByRole('dialog');
        const save = within(dialog).getByRole('button', { name: 'Save Changes' });
        expect(save).toBeDisabled();

        fireEvent.click(within(dialog).getAllByRole('switch')[0]);
        await vi.waitFor(() => expect(save).toBeEnabled());
        fireEvent.click(save);

        await vi.waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
        expect(mocks.update).toHaveBeenCalledWith({ reminderEnable: true });
    });
});

describe('buildPaymentLinkUpdate', () => {
    const initial = toUpdatePaymentLinkFormState(
        buildLink({ expiresAt: '2027-01-10T18:29:59.000Z', reminderEnable: null })
    );

    it('starts from the link as it is now', () => {
        expect(initial).toEqual({
            expiryDate: dayjs('2027-01-10T18:29:59.000Z').format('YYYY-MM-DD'),
            reminderEnable: false,
            acceptPartial: false,
        });
    });

    it('sends nothing when nothing changed', () => {
        expect(buildPaymentLinkUpdate(initial, { ...initial })).toEqual({});
    });

    it('sends only the fields that changed', () => {
        expect(
            buildPaymentLinkUpdate(initial, {
                ...initial,
                expiryDate: '2027-02-01',
                acceptPartial: true,
            })
        ).toEqual({
            expireBy: dayjs('2027-02-01').endOf('day').toISOString(),
            acceptPartial: true,
        });
    });
});
