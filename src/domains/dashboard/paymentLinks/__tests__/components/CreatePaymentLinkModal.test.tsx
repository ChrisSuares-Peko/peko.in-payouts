import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import CreatePaymentLinkModal from '../../components/CreatePaymentLinkModal';

const mocks = vi.hoisted(() => ({
    createLinkV2: vi.fn(),
    submittedValues: {
        amount: '500',
        purposeMessage: 'Invoice payment',
        customerName: 'Acme',
        customerEmail: 'a@b.com',
        customerPhone: '9876543210',
        expiryDate: '',
        acceptPartial: false,
        firstMinPartialAmount: '',
        notifySms: false,
        notifyEmail: false,
    },
}));

vi.mock('../../hooks/useCreatePaymentLinkV2', () => ({
    useCreatePaymentLinkV2: () => ({
        loading: false,
        createLinkV2: mocks.createLinkV2,
    }),
}));
vi.mock('../../components/createPaymentLink/CreatePaymentLinkForm', () => ({
    default: ({ onSubmit }: { onSubmit: (values: typeof mocks.submittedValues) => void }) => (
        <button type="button" onClick={() => onSubmit(mocks.submittedValues)}>
            create-form
        </button>
    ),
}));
vi.mock('../../components/createPaymentLink/CreatePaymentLinkSuccess', () => ({
    default: ({ paymentLink, showUpiApps }: { paymentLink: string; showUpiApps: boolean }) => (
        <div>
            created {paymentLink} upi-apps:{String(showUpiApps)}
        </div>
    ),
}));

describe('CreatePaymentLinkModal', () => {
    beforeEach(() => {
        mocks.createLinkV2.mockReset();
    });

    it('titles the form for a UPI payment link', () => {
        render(<CreatePaymentLinkModal open linkType="upi" onClose={vi.fn()} onSubmit={vi.fn()} />);

        expect(screen.getByText('Create UPI Payment Link')).toBeInTheDocument();
        expect(
            screen.getByText('Enter payment details to generate a UPI-only payment link')
        ).toBeInTheDocument();
        expect(screen.getByText('create-form')).toBeInTheDocument();
    });

    it('keeps the standard title for a standard payment link', () => {
        render(
            <CreatePaymentLinkModal open linkType="standard" onClose={vi.fn()} onSubmit={vi.fn()} />
        );

        expect(screen.getByText('Create Payment Link')).toBeInTheDocument();
        expect(
            screen.getByText('Enter payment details to generate a shareable link')
        ).toBeInTheDocument();
    });

    it('creates a standard link without UPI app shortcuts', async () => {
        mocks.createLinkV2.mockResolvedValue({
            paymentLink: 'https://pay.example/std',
            expiresAt: null,
        });
        const onSubmit = vi.fn();
        render(
            <CreatePaymentLinkModal
                open
                linkType="standard"
                onClose={vi.fn()}
                onSubmit={onSubmit}
            />
        );

        fireEvent.click(screen.getByText('create-form'));

        expect(
            await screen.findByText('created https://pay.example/std upi-apps:false')
        ).toBeInTheDocument();
        expect(mocks.createLinkV2).toHaveBeenCalledWith(mocks.submittedValues, 'standard');
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('creates a UPI link with UPI app shortcuts', async () => {
        mocks.createLinkV2.mockResolvedValue({
            paymentLink: 'https://pay.example/upi',
            expiresAt: '',
        });
        render(<CreatePaymentLinkModal open linkType="upi" onClose={vi.fn()} onSubmit={vi.fn()} />);

        fireEvent.click(screen.getByText('create-form'));

        expect(
            await screen.findByText('created https://pay.example/upi upi-apps:true')
        ).toBeInTheDocument();
        expect(mocks.createLinkV2).toHaveBeenCalledWith(mocks.submittedValues, 'upi');
    });

    it('stays on the form when the link could not be created', async () => {
        mocks.createLinkV2.mockResolvedValue(false);
        const onSubmit = vi.fn();
        render(
            <CreatePaymentLinkModal
                open
                linkType="standard"
                onClose={vi.fn()}
                onSubmit={onSubmit}
            />
        );

        fireEvent.click(screen.getByText('create-form'));

        await vi.waitFor(() => expect(mocks.createLinkV2).toHaveBeenCalled());
        expect(screen.getByText('create-form')).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
    });
});
