// jest-dom matcher types (toBeInTheDocument) — normally loaded via vitest.setup.ts, imported
// here too so the pre-commit scoped type-check (staged files only) can resolve them.
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import getInvoiceColumns from '../../utils/table_column/invoiceColumns';

vi.mock('../../utils/helperFunctions', () => ({
    formatCurrencyAmount: vi.fn((amount, currency) => `${currency} ${amount}`),
    formatDate: vi.fn(d => d),
    toTitleCase: vi.fn(s => s),
}));

vi.mock('../../assets/icons/invoiceList/mark-as-paid.svg', () => ({ default: 'mark-as-paid.svg' }));
vi.mock('../../assets/icons/invoiceList/view.svg', () => ({ default: 'view.svg' }));
vi.mock('../../assets/icons/recurring.svg', () => ({ default: 'recurring.svg' }));
vi.mock('../../constants/style', () => ({ STATUS_STYLE: {} }));

describe('getInvoiceColumns', () => {
    let cols: ReturnType<typeof getInvoiceColumns>;

    beforeEach(() => {
        vi.clearAllMocks();
        cols = getInvoiceColumns(vi.fn(), vi.fn(), vi.fn());
    });

    const invoiceIdCol = () => cols[0] as any;
    const totalAmountCol = () => cols[3] as any;
    const amountDueCol = () => cols[4] as any;

    it('renders prefix + invoiceNumber when prefix is set', () => {
        const renderFn = invoiceIdCol().render;
        const element = renderFn('001', { prefix: 'INV', invoiceNumber: '001' });
        render(element);
        expect(screen.getByText('INV001')).toBeInTheDocument();
    });

    it('renders just invoiceNumber when prefix is empty or null', () => {
        const renderFn = invoiceIdCol().render;
        const element = renderFn('001', { prefix: null, invoiceNumber: '001' });
        render(element);
        expect(screen.getByText('001')).toBeInTheDocument();
    });

    it('Total Amount column has title "Total Amount" and width 180', () => {
        const col = totalAmountCol();
        expect(col.title).toBe('Total Amount');
        expect(col.width).toBe(180);
    });

    it('Amount Due column has title "Amount Due" and width 180', () => {
        const col = amountDueCol();
        expect(col.title).toBe('Amount Due');
        expect(col.width).toBe(180);
    });

    it('Amount Due renders with red color #ef4444', () => {
        const renderFn = amountDueCol().render;
        const element = renderFn('500', { currency: 'INR', amountDue: '500' });
        const { container } = render(element);
        const el = container.firstChild as HTMLElement;
        expect(el).toBeTruthy();
        expect(el?.style?.color).toBe('rgb(239, 68, 68)');
    });

    it('Amount Due renders a zero balance in a neutral colour, not red', () => {
        const renderFn = amountDueCol().render;
        const element = renderFn('0', { currency: 'INR', amountDue: '0' });
        const { container } = render(element);
        const el = container.firstChild as HTMLElement;
        expect(el?.style?.color).toBe('rgb(66, 82, 109)');
    });

    const actionsCol = () => cols[cols.length - 1] as any;
    const renderActions = (row: Record<string, unknown>) =>
        render(
            actionsCol().render(null, {
                id: '1',
                prefix: 'INV',
                invoiceNumber: '2050',
                status: 'PENDING',
                amountPaid: '0',
                ...row,
            })
        );

    it('an unpaid invoice offers View, Mark paid, Edit, Duplicate, Send reminder and Cancel', () => {
        renderActions({});
        [
            'View invoice INV2050',
            'Mark invoice INV2050 as paid',
            'Edit invoice INV2050',
            'Duplicate invoice INV2050',
            'Send reminder for invoice INV2050',
            'Cancel invoice INV2050',
        ].forEach(name => expect(screen.getByRole('button', { name })).toBeInTheDocument());
        expect(screen.queryByRole('button', { name: /Delete invoice/ })).not.toBeInTheDocument();
    });

    it('hides Edit and Cancel once a payment exists, but keeps Duplicate and Send reminder', () => {
        renderActions({ status: 'PARTIAL', amountPaid: '500' });
        expect(
            screen.queryByRole('button', { name: 'Edit invoice INV2050' })
        ).not.toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Cancel invoice INV2050' })
        ).not.toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Duplicate invoice INV2050' })
        ).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Send reminder for invoice INV2050' })
        ).toBeInTheDocument();
    });

    it('hides Edit for an invoice with a credit note or an IRN', () => {
        const { unmount } = renderActions({ isCreditNoteCreated: true });
        expect(
            screen.queryByRole('button', { name: 'Edit invoice INV2050' })
        ).not.toBeInTheDocument();
        unmount();
        renderActions({ eInvoiceId: 12 });
        expect(
            screen.queryByRole('button', { name: 'Edit invoice INV2050' })
        ).not.toBeInTheDocument();
    });

    it('a paid invoice offers no reminder, edit or cancel', () => {
        renderActions({ status: 'PAID', amountPaid: '1000' });
        expect(screen.queryByRole('button', { name: /Send reminder/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Edit invoice/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Cancel invoice/ })).not.toBeInTheDocument();
    });

    it('calls onDuplicate / onSendReminder with the row', () => {
        const onDuplicate = vi.fn();
        const onSendReminder = vi.fn();
        cols = getInvoiceColumns(
            vi.fn(),
            vi.fn(),
            vi.fn(),
            undefined,
            vi.fn(),
            vi.fn(),
            onDuplicate,
            onSendReminder
        );
        renderActions({});
        screen.getByRole('button', { name: 'Duplicate invoice INV2050' }).click();
        screen.getByRole('button', { name: 'Send reminder for invoice INV2050' }).click();
        expect(onDuplicate).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));
        expect(onSendReminder).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));
    });

    it('shows "Overdue · Partial" for an overdue invoice that has a payment', () => {
        const statusCol = cols.find((c: any) => c.key === 'status') as any;
        render(statusCol.render('OVERDUE', { status: 'OVERDUE', amountPaid: '100' }));
        expect(screen.getByText('Overdue · Partial')).toBeInTheDocument();
    });
});
