import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { CustomerStatus, ServiceCustomers, ServiceDetail } from '../../../types';
import AllCustomers from '../AllCustomers';
import TopCustomers from '../TopCustomers';

const detail: ServiceDetail = {
    kind: 'service',
    id: '46',
    key: 'service:46',
    name: 'Electricity Bill',
    category: 'Bills & utilities',
    typeLabel: 'service',
    measure: 'gmv',
    totalCustomersOnPeko: 1212,
    sources: [],
    series: { day: [], week: [], month: [], year: [] },
};

const row = (rank: number, name: string, amount: number, status: CustomerStatus) => ({
    rank,
    businessId: String(rank),
    name,
    source: 'Direct' as const,
    transactions: 3,
    amount,
    sharePct: (amount / 16799362) * 100,
    lastOrder: '2026-10-06',
    status,
});

const customers: ServiceCustomers = {
    id: '46',
    name: 'Electricity Bill',
    measure: 'gmv',
    period: 'month',
    customersInPeriod: 62,
    amountInPeriod: 16799362,
    customers: [
        row(1, 'Business #885', 1909400, 'At risk'),
        row(2, 'Business #1312', 1639534, 'At risk'),
        row(3, 'Business #729', 1484800, 'Lost'),
        row(4, 'Business #749', 1216190, 'Lost'),
        row(5, 'Naav Innovations (P) Limited', 933240, 'Lapsed'),
    ],
};

const renderCard = (overrides: Partial<Parameters<typeof TopCustomers>[0]> = {}) => {
    const props = {
        index: 4,
        detail,
        period: 'month' as const,
        customers,
        isLoading: false,
        hasFailed: false,
        onRetry: vi.fn(),
        onViewAll: vi.fn(),
        ...overrides,
    };
    render(<TopCustomers {...props} />);
    return props;
};

describe('TopCustomers', { timeout: 20000 }, () => {
    it('lists the top customers with their share of the period, status and the total count', () => {
        renderCard();

        expect(
            screen.getByText('Electricity Bill · top customers · last 12 months')
        ).toBeInTheDocument();
        expect(screen.getByText('43%')).toHaveClass('text-brandColor');
        expect(
            screen.getByText(/of Electricity Bill GMV · ranked by GMV in the selected period/)
        ).toBeInTheDocument();
        const first = screen.getByText('Business #885').closest('tr') as HTMLElement;
        expect(within(first).getByText('₹19.1 L')).toBeInTheDocument();
        expect(within(first).getByText('11%')).toBeInTheDocument();
        expect(within(first).getByText('6 Oct')).toBeInTheDocument();
        expect(within(first).getByText('At risk')).toBeInTheDocument();
        expect(screen.getByText('Lapsed')).toBeInTheDocument();
        expect(screen.getByText('Showing top 5 of 62 customers')).toBeInTheDocument();
    });

    it('opens the full list from the button', () => {
        const { onViewAll } = renderCard();

        fireEvent.click(screen.getByRole('button', { name: /View all customers/ }));

        expect(onViewAll).toHaveBeenCalled();
    });

    it('says so when nobody used the service in the period, without a footer', () => {
        renderCard({ customers: { ...customers, customersInPeriod: 0, customers: [] } });

        expect(screen.getByText('No customers in this period')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /View all customers/ })).toBeNull();
    });

    it('offers a retry when the customers could not be loaded', () => {
        const { onRetry } = renderCard({ customers: undefined, hasFailed: true });

        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

        expect(onRetry).toHaveBeenCalled();
    });
});

describe('AllCustomers', { timeout: 20000 }, () => {
    it('searches the full list by name and goes back to the overview', () => {
        const onBack = vi.fn();
        render(
            <AllCustomers customers={customers} period="year" isLoading={false} onBack={onBack} />
        );

        expect(screen.getByText('Electricity Bill · all customers · all time')).toBeInTheDocument();
        fireEvent.change(screen.getByLabelText('Search customers'), { target: { value: 'naav' } });

        expect(screen.getByText('Naav Innovations (P) Limited')).toBeInTheDocument();
        expect(screen.queryByText('Business #885')).toBeNull();
        expect(screen.getByText(/1 of 62 shown/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Back to services overview/ }));
        expect(onBack).toHaveBeenCalled();
    });
});
