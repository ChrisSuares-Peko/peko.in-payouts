import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import PaymentLink from '../../pages/PaymentLink';
import { CreatePaymentLinkModalProps } from '../../types/paymentLinkTypes';

const navigate = vi.fn();

vi.mock('react-router-dom', async importOriginal => ({
    ...(await importOriginal<typeof import('react-router-dom')>()),
    useNavigate: () => navigate,
}));

vi.mock('../../hooks/useGetDashboardData', () => ({
    default: () => ({
        activePaymentLinksCount: 2,
        totalAmountThisMonth: 88200,
        transactions: [],
        isLoading: false,
        fetchDashboardData: vi.fn(),
    }),
}));
vi.mock('../../components/CreatePaymentLinkModal', () => ({
    default: ({ open, linkType }: CreatePaymentLinkModalProps) =>
        open ? <div>{`create-modal:${linkType}`}</div> : null,
}));

const renderPage = () =>
    render(
        <MemoryRouter>
            <PaymentLink />
        </MemoryRouter>
    );

const pickUpi = () => {
    fireEvent.click(screen.getByRole('radio', { name: /UPI Payment Link/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Create Now' }));
};

describe('PaymentLink landing page', () => {
    beforeEach(() => {
        navigate.mockClear();
    });

    it('shows Collect Payment above the stat cards', () => {
        renderPage();

        const collectPayment = screen.getByText('Collect Payment');
        const activeLinks = screen.getByText('Active Payment Links');
        expect(collectPayment.compareDocumentPosition(activeLinks)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING
        );
    });

    it('opens the type picker from the Create Payment Link card, then the UPI form', () => {
        renderPage();

        expect(screen.queryByText('Pick a Payment Link Type')).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('Create Payment Link'));
        expect(screen.getByText('Pick a Payment Link Type')).toBeInTheDocument();
        expect(screen.queryByText(/^create-modal:/)).not.toBeInTheDocument();

        pickUpi();

        expect(screen.getByText('create-modal:upi')).toBeInTheDocument();
    });

    it('opens the all payment links page from the header link', () => {
        renderPage();

        expect(screen.queryByRole('button', { name: /New Payment Link/ })).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'View All Payment Links' }));

        expect(navigate).toHaveBeenCalledWith(paths.paymentLinks.PaymentLinksList);
        expect(screen.queryByText('Pick a Payment Link Type')).not.toBeInTheDocument();
    });

    it('opens the standard form from the type picker', () => {
        renderPage();

        fireEvent.click(screen.getByText('Create Payment Link'));
        fireEvent.click(screen.getByRole('radio', { name: /Standard Payment Link/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Create Now' }));

        expect(screen.getByText('create-modal:standard')).toBeInTheDocument();
    });
});
