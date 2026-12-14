import { ComponentProps } from 'react';

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import KybDecisionForm from '../../../component/paymentLinksKyb/KybDecisionForm';
import { PaymentLinksKybDetail } from '../../../types/paymentLinksKyb';
import { kybApplication } from '../../fixtures/paymentLinksKyb';

vi.mock('@components/atomic/inputs/SelectInput', async () => ({
    default: (await import('../../fixtures/paymentLinksKybStubs')).FormikSelectStub,
}));
vi.mock('@components/molecular/modals/ConfirmationModal', async () => ({
    default: (await import('../../fixtures/paymentLinksKybStubs')).ConfirmationModalStub,
}));

const SUBMITTED = kybApplication({
    status: 'SUBMITTED',
    allowedStatuses: ['UNDER_REVIEW', 'REJECTED'],
    vendorEmail: { status: null, sentAt: null },
});
const UNDER_REVIEW = kybApplication();
const UNDER_REVIEW_WITH_KEYS = kybApplication({
    credentials: { keyId: 'key_live_A1b2C3', configured: true, updatedAt: null },
});
const VERIFIED = kybApplication({
    status: 'VERIFIED',
    allowedStatuses: ['REJECTED'],
    credentials: { keyId: 'key_live_A1b2C3', configured: true, updatedAt: null },
});
const REASON = 'The GST certificate is blurred';

const renderForm = (
    application: PaymentLinksKybDetail = SUBMITTED,
    props: Partial<ComponentProps<typeof KybDecisionForm>> = {}
) => {
    const onDecide = vi.fn().mockResolvedValue(true);
    const view = render(
        <KybDecisionForm
            application={application}
            saving={false}
            disabled={false}
            onDecide={onDecide}
            {...props}
        />
    );
    return { onDecide, ...view };
};

const statusSelect = () => screen.getByLabelText('New status');
const updateButton = () => screen.getByRole('button', { name: 'Update status' });
const choose = (status: string) => fireEvent.change(statusSelect(), { target: { value: status } });
const reasonInput = () =>
    screen.getByPlaceholderText(
        'Tell the corporate what to fix. They see this in the email and on their verification screen.'
    );

const submitAndConfirm = async (title: string, okText: string) => {
    await waitFor(() => expect(updateButton()).toBeEnabled());
    fireEvent.click(updateButton());
    const dialog = await screen.findByRole('dialog', { name: title });
    fireEvent.click(within(dialog).getByRole('button', { name: okText }));
};

describe('KybDecisionForm', () => {
    it('has nothing to decide before the corporate submits', () => {
        renderForm(kybApplication({ status: 'PENDING', allowedStatuses: [] }));

        expect(
            screen.getByText('Nothing to decide until the corporate submits their documents.')
        ).toBeInTheDocument();
        expect(screen.queryByLabelText('New status')).not.toBeInTheDocument();
    });

    it('has nothing to decide while a rejected corporate prepares new documents', () => {
        renderForm(kybApplication({ status: 'REJECTED', allowedStatuses: [] }));

        expect(
            screen.getByText('Nothing to decide until the corporate submits their documents again.')
        ).toBeInTheDocument();
    });

    it('offers only the statuses the server allows', () => {
        renderForm();

        expect(
            within(statusSelect())
                .getAllByRole('option')
                .map(option => option.textContent)
        ).toEqual(['Select', 'Under Review', 'Rejected']);
    });

    it('keeps Update status disabled until a status is chosen', async () => {
        renderForm();

        await waitFor(() => expect(updateButton()).toBeDisabled());
        choose('UNDER_REVIEW');

        await waitFor(() => expect(updateButton()).toBeEnabled());
    });

    it('confirms before sending the application to the payment partner', async () => {
        const { onDecide } = renderForm();
        choose('UNDER_REVIEW');

        await submitAndConfirm('Send this application to the payment partner?', 'Send');

        await waitFor(() => expect(onDecide).toHaveBeenCalledWith('UNDER_REVIEW', ''));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('asks for a reason before rejecting', async () => {
        const { onDecide } = renderForm();
        choose('REJECTED');

        fireEvent.change(reasonInput(), { target: { value: 'Too short' } });
        await waitFor(() => expect(updateButton()).toBeDisabled());
        fireEvent.change(reasonInput(), { target: { value: REASON } });

        await submitAndConfirm('Reject this application?', 'Reject');

        await waitFor(() => expect(onDecide).toHaveBeenCalledWith('REJECTED', REASON));
    });

    it('reports a badly spaced reason once the field is left', async () => {
        renderForm();
        choose('REJECTED');

        fireEvent.change(reasonInput(), { target: { value: ` ${REASON}` } });
        fireEvent.blur(reasonInput());

        expect(
            await screen.findByText('Rejection reason cannot start with whitespace')
        ).toBeInTheDocument();
    });

    it('calls rejecting a verified business a revocation', async () => {
        const { onDecide } = renderForm(VERIFIED);
        choose('REJECTED');
        fireEvent.change(reasonInput(), { target: { value: REASON } });

        await submitAndConfirm("Revoke this business's verification?", 'Revoke');

        await waitFor(() => expect(onDecide).toHaveBeenCalledWith('REJECTED', REASON));
    });

    it('will not verify a business before its API keys are added', async () => {
        renderForm(UNDER_REVIEW);
        choose('VERIFIED');

        expect(
            await screen.findByText("Add the corporate's API keys before you verify the business.")
        ).toBeInTheDocument();
        await waitFor(() => expect(updateButton()).toBeDisabled());
    });

    it('confirms before verifying a business whose keys are added', async () => {
        const { onDecide } = renderForm(UNDER_REVIEW_WITH_KEYS);
        choose('VERIFIED');

        expect(
            screen.queryByText("Add the corporate's API keys before you verify the business.")
        ).not.toBeInTheDocument();
        await submitAndConfirm('Verify this business?', 'Verify');

        await waitFor(() => expect(onDecide).toHaveBeenCalledWith('VERIFIED', ''));
    });

    it('changes nothing when the confirmation is cancelled', async () => {
        const { onDecide } = renderForm();
        choose('UNDER_REVIEW');

        await submitAndConfirm('Send this application to the payment partner?', 'No');

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(onDecide).not.toHaveBeenCalled();
        expect(statusSelect()).toHaveValue('UNDER_REVIEW');
    });

    it('holds the form while another action runs', async () => {
        renderForm(SUBMITTED, { disabled: true });

        expect(statusSelect()).toBeDisabled();
        await waitFor(() => expect(updateButton()).toBeDisabled());
    });

    it('starts again once the application moves to a new status', async () => {
        const { rerender } = renderForm();
        choose('UNDER_REVIEW');
        await waitFor(() => expect(updateButton()).toBeEnabled());

        rerender(
            <KybDecisionForm
                application={UNDER_REVIEW}
                saving={false}
                disabled={false}
                onDecide={vi.fn()}
            />
        );

        expect(statusSelect()).toHaveValue('');
        expect(
            within(statusSelect())
                .getAllByRole('option')
                .map(option => option.textContent)
        ).toEqual(['Select', 'Verified', 'Rejected']);
    });
});
