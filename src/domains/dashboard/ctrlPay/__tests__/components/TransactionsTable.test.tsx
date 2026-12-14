import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import TransactionsTable from '../../components/transactions/TransactionsTable';
import { apiTransaction } from '../fixtures';

const originalWidth = window.innerWidth;

const setViewportWidth = (width: number) => {
    Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: width,
    });
};

const renderTable = (onView = vi.fn()) => {
    const txn = apiTransaction();
    render(
        <TransactionsTable
            page={{ rows: [txn], total: 1 }}
            isLoading={false}
            currentPage={1}
            onPageChange={vi.fn()}
            onView={onView}
            onRetry={vi.fn()}
        />
    );
    return { txn, onView };
};

const headerTitles = () =>
    screen
        .getAllByRole('columnheader')
        .map(header => header.textContent?.trim() ?? '')
        .filter(Boolean);

describe('TransactionsTable', () => {
    afterEach(() => setViewportWidth(originalWidth));

    it('lists the date first, then the transaction ID and UPI RRN, with actions last', () => {
        setViewportWidth(1920);
        renderTable();

        expect(headerTitles()).toEqual([
            'Date',
            'Transaction ID',
            'UPI RRN',
            'Paid to / from',
            'Amount',
            'Status',
            'Method',
            'Balance after',
            'Actions',
        ]);
    });

    it('keeps the actions column visible and last when narrower screens fold other columns', () => {
        setViewportWidth(700);
        renderTable();

        const titles = headerTitles();
        expect(titles.slice(0, 3)).toEqual(['Date', 'Transaction ID', 'UPI RRN']);
        expect(titles).not.toContain('Paid to / from');
        expect(titles[titles.length - 1]).toBe('Actions');
    });

    it('pins the actions column to the right edge so View stays reachable while scrolling', () => {
        setViewportWidth(1440);
        const { txn } = renderTable();

        expect(screen.getByRole('columnheader', { name: 'Actions' })).toHaveClass(
            'ant-table-cell-fix-right'
        );
        const row = screen.getByText(txn.reference).closest('tr') as HTMLElement;
        expect(within(row).getByRole('button', { name: 'View' }).closest('td')).toHaveClass(
            'ant-table-cell-fix-right'
        );
    });

    it('opens the transaction from its row action', () => {
        setViewportWidth(1920);
        const { txn, onView } = renderTable();

        const row = screen.getByText(txn.reference).closest('tr') as HTMLElement;
        fireEvent.click(within(row).getByRole('button', { name: 'View' }));

        expect(onView).toHaveBeenCalledWith(txn);
    });
});
