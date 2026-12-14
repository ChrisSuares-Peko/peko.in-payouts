import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { formatCompleteDate } from '@utils/dateFormat';

import KybVendorEmailSection from '../../../component/paymentLinksKyb/KybVendorEmailSection';
import { PaymentLinksKybVendorEmail } from '../../../types/paymentLinksKyb';

vi.mock('@components/molecular/modals/ConfirmationModal', async () => ({
    default: (await import('../../fixtures/paymentLinksKybStubs')).ConfirmationModalStub,
}));

const SENT_AT = '2026-12-02T10:00:00.000Z';

const renderSection = (
    vendorEmail: PaymentLinksKybVendorEmail,
    props: Partial<{ canSend: boolean; sending: boolean; disabled: boolean }> = {}
) => {
    const onSend = vi.fn().mockResolvedValue(true);
    render(
        <KybVendorEmailSection
            vendorEmail={vendorEmail}
            canSend
            sending={false}
            disabled={false}
            onSend={onSend}
            {...props}
        />
    );
    return onSend;
};

describe('KybVendorEmailSection', () => {
    it('shows when the email went out', () => {
        renderSection({ status: true, sentAt: SENT_AT });

        expect(screen.getByText('Sent')).toBeInTheDocument();
        expect(
            screen.getByText(`Sent to the payment partner on ${formatCompleteDate(SENT_AT)}.`)
        ).toBeInTheDocument();
    });

    it('still says it was sent when the time is unknown', () => {
        renderSection({ status: true, sentAt: null });

        expect(screen.getByText('Sent to the payment partner.')).toBeInTheDocument();
    });

    it('asks before sending the same documents again', async () => {
        const onSend = renderSection({ status: true, sentAt: SENT_AT });

        fireEvent.click(screen.getByRole('button', { name: 'Send again' }));

        expect(onSend).not.toHaveBeenCalled();
        const dialog = screen.getByRole('dialog', {
            name: 'Send the documents to the payment partner again?',
        });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Send again' }));

        await waitFor(() => expect(onSend).toHaveBeenCalledTimes(1));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('sends nothing when the resend is cancelled', () => {
        const onSend = renderSection({ status: true, sentAt: SENT_AT });

        fireEvent.click(screen.getByRole('button', { name: 'Send again' }));
        fireEvent.click(screen.getByRole('button', { name: 'No' }));

        expect(onSend).not.toHaveBeenCalled();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('retries a failed email straight away', () => {
        const onSend = renderSection({ status: false, sentAt: null });

        expect(screen.getByText('Not sent')).toBeInTheDocument();
        expect(
            screen.getByText('The last attempt did not go out. Retry to send it.')
        ).toBeInTheDocument();
        const retry = screen.getByRole('button', { name: 'Retry' });
        expect(retry).toHaveClass('ant-btn-dangerous');

        fireEvent.click(retry);

        expect(onSend).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('sends an email that was never attempted straight away', () => {
        const onSend = renderSection({ status: null, sentAt: null });

        expect(screen.getByText('Not attempted')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Send' }));

        expect(onSend).toHaveBeenCalledTimes(1);
    });

    it('hides the action from an admin who cannot update', () => {
        renderSection({ status: false, sentAt: null }, { canSend: false });

        expect(screen.getByText('Not sent')).toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('holds the action while another one is running', () => {
        renderSection({ status: false, sentAt: null }, { disabled: true });

        expect(screen.getByRole('button', { name: 'Retry' })).toBeDisabled();
    });

    it('spins the action while the email is sent', () => {
        renderSection({ status: false, sentAt: null }, { sending: true });

        expect(screen.getByRole('button', { name: /Retry/ })).toHaveClass('ant-btn-loading');
    });
});
