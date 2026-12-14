import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import InvoiceTimeline from '../../../components/invoiceDetails/InvoiceTimeline';

const renderWithStatus = (status: string) =>
    render(
        <InvoiceTimeline
            invoiceData={
                {
                    id: 1,
                    status,
                    invoiceDate: '2026-10-01',
                    dueDate: '2026-10-15',
                    paymentDate: '2026-10-10',
                } as any
            }
        />
    );

describe('InvoiceTimeline', () => {
    it('shows a pending payment step for a pending invoice', () => {
        renderWithStatus('PENDING');
        expect(screen.getByText('Payment Pending')).toBeInTheDocument();
        expect(screen.getByText('Paid')).toBeInTheDocument();
        expect(screen.queryByText('Not Paid')).not.toBeInTheDocument();
    });

    it('shows "Partially Paid" (not "Not Paid") for a partial invoice', () => {
        renderWithStatus('PARTIAL');
        expect(screen.getByText('Partially Paid')).toBeInTheDocument();
        expect(screen.getByText('Fully Paid')).toBeInTheDocument();
        expect(screen.queryByText('Not Paid')).not.toBeInTheDocument();
    });

    it('marks an overdue invoice as Overdue', () => {
        renderWithStatus('OVERDUE');
        expect(screen.getByText('Overdue')).toBeInTheDocument();
    });

    it('ends the timeline at Cancelled for a cancelled invoice', () => {
        renderWithStatus('CANCELLED');
        expect(screen.getByText('Cancelled')).toBeInTheDocument();
        expect(screen.queryByText('Paid')).not.toBeInTheDocument();
    });

    it('shows Paid as the final step for a paid invoice', () => {
        renderWithStatus('PAID');
        expect(screen.getByText('Paid')).toBeInTheDocument();
    });
});
