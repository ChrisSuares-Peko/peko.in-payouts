import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ServiceItem, ServicesOverview } from '../../../types';
import BestPerforming from '../BestPerforming';

const service = (index: number, overrides: Partial<ServiceItem> = {}): ServiceItem => ({
    kind: 'service',
    id: String(index),
    key: `service:${index}`,
    name: `Service ${index}`,
    category: index % 2 ? 'Travel' : 'Bills & utilities',
    typeLabel: 'service',
    measure: 'gmv',
    amount: (13 - index) * 100000,
    transactions: 10,
    totalCustomers: 20,
    activeCustomers: index,
    activeCustomersPrevious: index,
    amountThisMonth: 70,
    amountPreviousMonth: 100,
    newCustomersThisMonth: 0,
    newCustomersPreviousMonth: 0,
    amountRank: index,
    ...overrides,
});

const overview: ServicesOverview = {
    totalCustomersOnPeko: 100,
    services: Array.from({ length: 12 }, (_, i) => service(i + 1)),
    plans: [service(1, { kind: 'plan', id: 'Peko+', key: 'plan:Peko+', name: 'Peko+' })],
};

const renderSection = (overrides: Partial<Parameters<typeof BestPerforming>[0]> = {}) => {
    const props = {
        overview,
        list: 'service' as const,
        onListChange: vi.fn(),
        selectedKey: 'service:1',
        onSelect: vi.fn(),
        onViewAll: vi.fn(),
        ...overrides,
    };
    render(<BestPerforming {...props} />);
    return props;
};

const rows = () => screen.getAllByRole('button', { name: /^\d+\s*Service/ });

describe('BestPerforming', { timeout: 20000 }, () => {
    it('shows the top 10 by GMV with the monthly change and marks the open service', () => {
        renderSection();

        expect(screen.getByText('Top services by GMV')).toBeInTheDocument();
        expect(rows()).toHaveLength(10);
        expect(within(rows()[0]).getByText('Service 1')).toBeInTheDocument();
        expect(within(rows()[0]).getByText('₹12 L')).toBeInTheDocument();
        expect(within(rows()[0]).getByLabelText('Down 30%')).toBeInTheDocument();
        expect(rows()[0]).toHaveAttribute('aria-current', 'true');
        expect(screen.getByText('Showing top 10 of 12 services')).toBeInTheDocument();
    });

    it('opens a service when its row is clicked', () => {
        const { onSelect } = renderSection();

        fireEvent.click(within(rows()[2]).getByText('Service 3'));

        expect(onSelect).toHaveBeenCalledWith(overview.services[2]);
    });

    it('filters by name or category and keeps each service’s overall rank', () => {
        renderSection();

        fireEvent.change(screen.getByLabelText('Search services'), {
            target: { value: 'service 12' },
        });

        expect(rows()).toHaveLength(1);
        expect(within(rows()[0]).getByText('12')).toBeInTheDocument();
        expect(screen.getByText('Showing top 1 of 1 services')).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText('Search services'), {
            target: { value: 'no such thing' },
        });

        expect(screen.getByText('No services match “no such thing”')).toBeInTheDocument();
    });

    it('re-ranks by active customers when that measure is chosen', () => {
        renderSection();

        fireEvent.click(screen.getByText('Active customers'));

        expect(screen.getByText('Top services by active customers')).toBeInTheDocument();
        expect(within(rows()[0]).getByText('Service 12')).toBeInTheDocument();
    });

    it('marks the amount of a payment service as collected while ranking by amount', () => {
        renderSection({
            overview: {
                ...overview,
                services: overview.services.map((entry, index) =>
                    index === 5 ? { ...entry, name: 'Payment Links', measure: 'collected' } : entry
                ),
            },
        });
        const paymentLinks = screen.getByRole('button', { name: /Payment Links/ });

        expect(within(paymentLinks).getByText('collected')).toBeInTheDocument();
        expect(within(rows()[0]).queryByText('collected')).not.toBeInTheDocument();

        fireEvent.click(screen.getByText('Active customers'));

        expect(
            within(screen.getByRole('button', { name: /Payment Links/ })).queryByText('collected')
        ).not.toBeInTheDocument();
    });

    it('switches to plans and opens the full list', () => {
        const { onListChange, onViewAll } = renderSection();

        fireEvent.click(screen.getByText('Plans & add-ons'));
        fireEvent.click(screen.getByRole('button', { name: /View all services/ }));

        expect(onListChange).toHaveBeenCalledWith('plan');
        expect(onViewAll).toHaveBeenCalled();
    });
});
