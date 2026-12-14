import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { PostpaidEligibility } from '../../../postpaid/types';
import PostpaidPaymentOption, {
    PostpaidPaymentOptionProps,
} from '../../components/postpaid/PostpaidPaymentOption';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return { ...actual, useNavigate: () => mockNavigate };
});

const available: PostpaidEligibility = {
    state: 'available',
    creditLimit: '50000.00',
    available: '47626.25',
    paymentMethod: 'bankTransfer',
    billSoFar: '2373.75',
    billMonth: '2026-11',
    dueDate: '2026-12-05',
    autopayCard: null,
};

const renderOption = (over: Partial<PostpaidPaymentOptionProps> = {}) => {
    const props: PostpaidPaymentOptionProps = {
        state: 'available',
        eligibility: available,
        payable: 623.75,
        serviceKey: 'bbps_utility_electricity',
        selected: false,
        busy: false,
        onSelect: vi.fn(),
        onRetry: vi.fn(),
        ...over,
    };
    render(
        <MemoryRouter>
            <PostpaidPaymentOption {...props} />
        </MemoryRouter>
    );
    return props;
};

describe('PostpaidPaymentOption', () => {
    it('offers the available limit and selects on click', () => {
        const props = renderOption();

        expect(screen.getByText('Peko Postpaid')).toBeInTheDocument();
        expect(screen.getByText('Available ₹ 47,626.25 of ₹ 50,000.00')).toBeInTheDocument();
        expect(screen.getByText('Pay by 05 Dec 2026')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Peko Postpaid'));
        expect(props.onSelect).toHaveBeenCalled();
    });

    it('shows the bill impact once selected', () => {
        renderOption({ selected: true });

        expect(screen.getByText('November bill so far')).toBeInTheDocument();
        expect(screen.getByText('+ ₹ 623.75')).toBeInTheDocument();
        expect(screen.getByText('November bill after this')).toBeInTheDocument();
        expect(screen.getByText('₹ 2,997.50')).toBeInTheDocument();
        expect(screen.getByText('Pay by 05 Dec 2026 by bank transfer.')).toBeInTheDocument();
    });

    it('explains a failed attempt and keeps the option selectable', () => {
        renderOption({ state: 'paymentFailed', selected: true });

        expect(screen.getByText('Payment didn’t go through')).toBeInTheDocument();
        expect(screen.getByText('November bill so far')).toBeInTheDocument();
    });

    it('disables the row when the credit is not enough and links to the bill', () => {
        const props = renderOption({
            state: 'notEnoughCredit',
            eligibility: { ...available, state: 'notEnoughCredit', available: '100.00' },
        });

        expect(screen.getByText('Peko Postpaid').closest('button')).toBeDisabled();
        expect(
            screen.getByText(
                'This payment needs ₹ 623.75, which is more than your available credit.'
            )
        ).toBeInTheDocument();
        fireEvent.click(screen.getByText('Pay your bill early'));
        expect(mockNavigate).toHaveBeenCalledWith('/postpaid/bills/current');
        expect(props.onSelect).not.toHaveBeenCalled();
    });

    it('names the service limit that blocks the payment and what is left under it', () => {
        const serviceLimit = {
            rule: 'perDay' as const,
            allowed: '400.00',
            message: 'Peko Postpaid allows up to ₹ 25,000.00 a day for this service.',
        };
        const props = renderOption({
            state: 'notEnoughCredit',
            eligibility: { ...available, state: 'notEnoughCredit', serviceLimit },
        });

        expect(screen.getByText('Peko Postpaid').closest('button')).toBeDisabled();
        expect(screen.getByText(serviceLimit.message)).toBeInTheDocument();
        expect(
            screen.getByText(
                '₹ 400.00 is left under this limit. Choose another payment method for this payment.'
            )
        ).toBeInTheDocument();
        expect(screen.queryByText('Pay your bill early')).not.toBeInTheDocument();
        expect(props.onSelect).not.toHaveBeenCalled();
    });

    it('offers to pay early when the new-account ramp blocks the payment', () => {
        renderOption({
            state: 'notEnoughCredit',
            eligibility: {
                ...available,
                state: 'notEnoughCredit',
                serviceLimit: {
                    rule: 'newAccount',
                    allowed: '0.00',
                    message:
                        'New accounts can use up to ₹ 25,000.00 of their limit in the first 30 days.',
                },
            },
        });

        expect(screen.getByText('Pay your bill early')).toBeInTheDocument();
    });

    it('shows how much the service may still use when a limit applies', () => {
        renderOption({
            eligibility: {
                ...available,
                serviceLimit: { rule: 'perTransaction', allowed: '10000.00', message: 'x' },
            },
        });

        expect(
            screen.getByText(
                'Available ₹ 47,626.25 of ₹ 50,000.00 · Up to ₹ 10,000.00 for this service'
            )
        ).toBeInTheDocument();
    });

    it('names the service from the checkout when Postpaid does not cover it, inside the box', () => {
        renderOption({
            state: 'notEligible',
            serviceName: 'eSIM',
            eligibility: { ...available, state: 'notEligible', serviceLabel: 'esim_tunz' },
        });

        const note = screen.getByText('Not available for eSIM');
        const row = screen.getByText('Peko Postpaid').closest('button');
        expect(row).toBeDisabled();
        expect(row?.parentElement).toContainElement(note);
    });

    it('invites a corporate without an application to apply', () => {
        renderOption({ state: 'notApplied', eligibility: { state: 'notApplied' } });

        expect(
            screen.getByText(
                'Get a monthly credit limit and pay for business purchases once a month.'
            )
        ).toBeInTheDocument();
        fireEvent.click(screen.getByText('Apply now'));
        expect(mockNavigate).toHaveBeenCalledWith('/postpaid/apply/business');
    });

    it('names the overdue bill and offers to pay it', () => {
        renderOption({
            state: 'billOverdue',
            eligibility: {
                state: 'billOverdue',
                overdueBill: {
                    id: '3',
                    billMonth: '2026-10',
                    totalAmount: '12350.00',
                    paidAmount: '0.00',
                    dueDate: '2026-11-05',
                    status: 'overdue',
                },
            },
        });

        expect(screen.getByText('Postpaid is paused')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Your October bill of ₹ 12,350.00 was due on 05 Nov 2026. Pay it to use Postpaid again.'
            )
        ).toBeInTheDocument();
        fireEvent.click(screen.getByText('Pay bill'));
        expect(mockNavigate).toHaveBeenCalledWith('/postpaid/bills/2026-10');
    });

    it('retries when the balance could not be loaded', () => {
        const props = renderOption({ state: 'loadError', eligibility: null });

        expect(screen.getByText('We couldn’t load your Postpaid balance.')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Retry'));
        expect(props.onRetry).toHaveBeenCalled();
    });

    it('shows a skeleton while loading', () => {
        renderOption({ state: 'loading', eligibility: null });

        expect(screen.getByText('Loading Peko Postpaid')).toBeInTheDocument();
        expect(screen.queryByText('Peko Postpaid')).not.toBeInTheDocument();
    });
});
