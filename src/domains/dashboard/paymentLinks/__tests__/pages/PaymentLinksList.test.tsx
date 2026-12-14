import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { formatCompleteDate } from '@utils/dateFormat';

import PaymentLinksList from '../../pages/PaymentLinksList';

const listState = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
const filterState = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

vi.mock('../../hooks/useGetPaymentLinksList', () => ({
    PAYMENT_LINKS_PAGE_SIZE: 10,
    default: () => listState.current,
}));
vi.mock('../../hooks/usePaymentLinkListFilters', () => ({
    default: () => filterState.current,
}));

const STATUS_OPTIONS = [
    { value: 'ACTIVE', label: 'Active' },
    { value: 'PENDING', label: 'Created' },
    { value: 'SUCCESS', label: 'Paid' },
];
const TYPE_OPTIONS = [
    { value: 'standard', label: 'Standard' },
    { value: 'upi', label: 'UPI' },
];

const LINK = {
    id: 7,
    transactionId: 'PYT_TXN0007',
    referenceId: 'ref0001',
    type: 'standard',
    status: 'SUCCESS',
    statusLabel: 'Paid',
    paymentLink: 'https://pay.example/l/7',
    amount: 125000.5,
    customerName: null,
    createdAt: '2026-12-08T10:00:00.000Z',
};

const handlers = {
    setPage: vi.fn(),
    changeSearch: vi.fn(),
    changeStatusFilter: vi.fn(),
    changeTypeFilter: vi.fn(),
    changeDateRange: vi.fn(),
};

const originalWidth = window.innerWidth;

const setState = (list: Record<string, unknown> = {}, filters: Record<string, unknown> = {}) => {
    listState.current = {
        isLoading: false,
        links: [LINK],
        total: 1,
        page: 1,
        search: '',
        statusFilter: '',
        typeFilter: '',
        dateRange: null,
        ...handlers,
        ...list,
    };
    filterState.current = {
        statusOptions: STATUS_OPTIONS,
        typeOptions: TYPE_OPTIONS,
        filtersLoading: false,
        ...filters,
    };
};

const openSelect = (label: string) => {
    fireEvent.mouseDown(screen.getByRole('combobox', { name: label }));
};

describe('PaymentLinksList page', () => {
    beforeEach(() => {
        Object.values(handlers).forEach(handler => handler.mockClear());
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1800 });
        setState();
    });

    afterEach(() => {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
    });

    it('lists each link with its id, amount, link, label and reference', () => {
        render(<PaymentLinksList />);

        const row = screen.getByText('PYT_TXN0007').closest('tr') as HTMLElement;
        expect(within(row).getByText('₹1,25,000.50')).toBeInTheDocument();
        expect(within(row).getByText('N/A')).toBeInTheDocument();
        expect(within(row).getByText('Paid')).toBeInTheDocument();
        expect(within(row).getByText('ref0001')).toBeInTheDocument();
        expect(within(row).getByText(formatCompleteDate(LINK.createdAt))).toBeInTheDocument();
        const link = within(row).getByRole('link', { name: 'https://pay.example/l/7' });
        expect(link).toHaveAttribute('href', 'https://pay.example/l/7');
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('falls back to the raw status when the server sends no label', () => {
        setState({ links: [{ ...LINK, status: 'ON_HOLD', statusLabel: null }] });
        render(<PaymentLinksList />);

        expect(screen.getByText('ON_HOLD')).toBeInTheDocument();
    });

    it('shows skeletons instead of filters while the options load', () => {
        setState({}, { filtersLoading: true, statusOptions: [], typeOptions: [] });
        render(<PaymentLinksList />);

        expect(screen.queryByRole('button', { name: 'All' })).not.toBeInTheDocument();
        expect(
            screen.queryByRole('combobox', { name: 'Payment link status' })
        ).not.toBeInTheDocument();
        expect(screen.getByPlaceholderText('Search in Payment Link Id')).toBeInTheDocument();
    });

    it('builds the status tabs from the server options and marks the selected one', () => {
        setState({ statusFilter: 'ACTIVE' });
        render(<PaymentLinksList />);

        const tabs = ['All', 'Active', 'Created', 'Paid'].map(name =>
            screen.getByRole('button', { name })
        );
        expect(tabs.map(tab => tab.getAttribute('aria-pressed'))).toEqual([
            'false',
            'true',
            'false',
            'false',
        ]);

        fireEvent.click(screen.getByRole('button', { name: 'Paid' }));
        expect(handlers.changeStatusFilter).toHaveBeenCalledWith('SUCCESS');

        fireEvent.click(screen.getByRole('button', { name: 'All' }));
        expect(handlers.changeStatusFilter).toHaveBeenCalledWith('');
    });

    it('filters by status and type from the dropdowns', () => {
        render(<PaymentLinksList />);

        openSelect('Payment link status');
        fireEvent.click(screen.getByTitle('Payment Link Status: Created'));
        expect(handlers.changeStatusFilter).toHaveBeenCalledWith('PENDING');

        openSelect('Payment link type');
        fireEvent.click(screen.getByTitle('UPI'));
        expect(handlers.changeTypeFilter).toHaveBeenCalledWith('upi');
    });

    it('clears the type filter when All types is picked again', () => {
        setState({ typeFilter: 'upi' });
        render(<PaymentLinksList />);

        openSelect('Payment link type');
        fireEvent.click(screen.getByTitle('Payment Link Type'));

        expect(handlers.changeTypeFilter).toHaveBeenCalledWith('');
    });

    it('passes the typed search to the list', () => {
        render(<PaymentLinksList />);

        fireEvent.change(screen.getByPlaceholderText('Search in Payment Link Id'), {
            target: { value: 'PYT' },
        });

        expect(handlers.changeSearch).toHaveBeenCalledWith('PYT');
    });

    it('pages through the results', () => {
        setState({ total: 25 });
        render(<PaymentLinksList />);

        fireEvent.click(screen.getByTitle('2'));

        expect(handlers.setPage).toHaveBeenCalledWith(2, 10);
    });
});
