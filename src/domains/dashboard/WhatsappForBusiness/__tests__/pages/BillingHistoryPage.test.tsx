import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import BillingHistoryPage from '../../pages/BillingHistoryPage';

vi.mock('../../components/billingHistory/BillingHistory', () => ({
    default: () => <div data-testid="billing-history">Top-Up History Content</div>,
}));

vi.mock('../../components/billingHistory/OrderTable', () => ({
    default: ({ refresh }: { refresh: boolean }) => (
        <div data-testid="orders-table">{refresh ? 'Refreshed' : 'Orders Table Content'}</div>
    ),
}));

vi.mock('../../components/billingHistory/ManageSubscription', () => ({
    default: ({ setRefresh }: { setRefresh: (value: boolean) => void }) => (
        <button type="button" data-testid="manage-subscription" onClick={() => setRefresh(true)}>
            Manage Subscription
        </button>
    ),
}));

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: vi.fn(),
        useLocation: vi.fn(),
    };
});

const renderPage = () =>
    render(
        <MemoryRouter>
            <BillingHistoryPage />
        </MemoryRouter>
    );

describe('BillingHistoryPage', () => {
    beforeEach(() => {
        (useLocation as Mock).mockReturnValue({ state: {} });
    });

    it('renders manage subscription and the default tab (Billing History)', () => {
        renderPage();

        expect(screen.getByTestId('manage-subscription')).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Billing History' })).toHaveAttribute(
            'aria-selected',
            'true'
        );
        expect(screen.getByTestId('orders-table')).toBeInTheDocument();
        expect(screen.queryByTestId('billing-history')).not.toBeInTheDocument();
    });

    it('switches to Top-Up History tab on click', async () => {
        renderPage();

        fireEvent.click(screen.getByRole('tab', { name: 'Top-Up History' }));

        await waitFor(() => {
            expect(screen.getByTestId('billing-history')).toBeInTheDocument();
            expect(screen.getByRole('tab', { name: 'Top-Up History' })).toHaveAttribute(
                'aria-selected',
                'true'
            );
        });
    });

    it('handles initial active tab from location.state', () => {
        (useLocation as Mock).mockReturnValue({ state: { activeTab: '2' } });

        renderPage();

        expect(screen.getByTestId('billing-history')).toBeInTheDocument();
        expect(screen.queryByTestId('orders-table')).not.toBeInTheDocument();
    });

    it('refreshes the orders table when manage subscription requests it', async () => {
        renderPage();

        fireEvent.click(screen.getByTestId('manage-subscription'));

        await waitFor(() => expect(screen.getByText('Refreshed')).toBeInTheDocument());
    });
});
