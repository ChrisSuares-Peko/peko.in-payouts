import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { installMatchMedia } from '../../../postpaid/__tests__/fixtures/application';
import { PostpaidEligibility } from '../../../postpaid/types';
import PostpaidConfirmModal from '../../components/postpaid/PostpaidConfirmModal';

const eligibility: PostpaidEligibility = {
    state: 'available',
    creditLimit: '50000.00',
    available: '47626.25',
    paymentMethod: 'autopay',
    billSoFar: '2373.75',
    billMonth: '2026-11',
    dueDate: '2026-12-05',
    autopayCard: {
        id: '1',
        gateway: 'cashfree',
        cardBrand: 'Visa',
        last4: '4417',
        expiryMonth: 8,
        expiryYear: 2028,
        isDefault: true,
        status: 'active',
    },
};

describe('PostpaidConfirmModal', () => {
    it('summarises the payment and its effect on the limit, then confirms', () => {
        installMatchMedia();
        const onConfirm = vi.fn();
        const onCancel = vi.fn();
        render(
            <PostpaidConfirmModal
                open
                eligibility={eligibility}
                payable={623.75}
                serviceLabel="Tata Power"
                isPaying={false}
                onCancel={onCancel}
                onConfirm={onConfirm}
            />
        );

        expect(screen.getByText('Confirm Postpaid payment')).toBeInTheDocument();
        expect(screen.getByText('Peko pays this bill for you')).toBeInTheDocument();
        expect(screen.getByText('You pay it with your November bill.')).toBeInTheDocument();
        expect(screen.getByText('Tata Power')).toBeInTheDocument();
        expect(screen.getByText('Available credit now')).toBeInTheDocument();
        expect(screen.getByText('₹ 47,002.50')).toBeInTheDocument();
        expect(screen.getByText('₹ 2,997.50')).toBeInTheDocument();
        expect(screen.getAllByText('Pay by 05 Dec 2026 by bank transfer.').length).toBeGreaterThan(
            0
        );

        fireEvent.click(screen.getByText('Confirm and pay'));
        expect(onConfirm).toHaveBeenCalled();
        fireEvent.click(screen.getByText('Cancel'));
        expect(onCancel).toHaveBeenCalled();
    });

    it('tells a subscription buyer how renewals are paid', () => {
        installMatchMedia();
        render(
            <PostpaidConfirmModal
                open
                eligibility={eligibility}
                payable={1180}
                serviceLabel="Peko+"
                note="Renews from your Peko Postpaid credit while credit is available. Cancel anytime."
                isPaying={false}
                onCancel={vi.fn()}
                onConfirm={vi.fn()}
            />
        );

        expect(
            screen.getByText(
                'Renews from your Peko Postpaid credit while credit is available. Cancel anytime.'
            )
        ).toBeInTheDocument();
    });

    it('renders nothing without an eligibility', () => {
        const { container } = render(
            <PostpaidConfirmModal
                open
                eligibility={null}
                payable={1}
                serviceLabel="x"
                isPaying={false}
                onCancel={vi.fn()}
                onConfirm={vi.fn()}
            />
        );
        expect(container).toBeEmptyDOMElement();
    });
});
