import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import BookingSummary from '../../components/BookingSummary';
import type { StopPoint } from '../../types/buslist';

const boarding: StopPoint = { id: 'bp1', name: 'Majestic', time: '09:00 PM', date: '15 Mar', address: 'KR Market' };
const drop: StopPoint = { id: 'dp1', name: 'Koyambedu', time: '05:00 AM', date: '16 Mar', address: 'CMBT' };

describe('BookingSummary', () => {
    it('formats the total amount in en-IN with two decimals', () => {
        render(<BookingSummary totalAmount={123456.5} selectedSeats={[]} onProceed={vi.fn()} />);

        expect(screen.getByText('₹1,23,456.50')).toBeInTheDocument();
    });

    it('shows placeholders when no seats or stops are selected', () => {
        render(<BookingSummary totalAmount={0} selectedSeats={[]} onProceed={vi.fn()} />);

        expect(screen.getByText('₹0.00')).toBeInTheDocument();
        // seats, boarding name and drop name all fall back to an em dash
        expect(screen.getAllByText('—')).toHaveLength(3);
    });

    it('lists selected seats and boarding / drop details', () => {
        render(
            <BookingSummary
                totalAmount={1900}
                selectedSeats={['L1', 'L4']}
                boardingPoint={boarding}
                dropPoint={drop}
                onProceed={vi.fn()}
            />,
        );

        expect(screen.getByText('L1, L4')).toBeInTheDocument();
        expect(screen.getByText('Majestic')).toBeInTheDocument();
        expect(screen.getByText('09:00 PM, 15 Mar')).toBeInTheDocument();
        expect(screen.getByText('Koyambedu')).toBeInTheDocument();
        expect(screen.getByText('05:00 AM, 16 Mar')).toBeInTheDocument();
    });

    it('disables Proceed when no seat is selected', () => {
        render(<BookingSummary totalAmount={0} selectedSeats={[]} boardingPoint={boarding} dropPoint={drop} onProceed={vi.fn()} />);

        expect(screen.getByRole('button', { name: 'Proceed' })).toBeDisabled();
    });

    it('disables Proceed when the boarding point is missing', () => {
        render(<BookingSummary totalAmount={950} selectedSeats={['L1']} dropPoint={drop} onProceed={vi.fn()} />);

        expect(screen.getByRole('button', { name: 'Proceed' })).toBeDisabled();
    });

    it('disables Proceed when the drop point is missing', () => {
        render(<BookingSummary totalAmount={950} selectedSeats={['L1']} boardingPoint={boarding} onProceed={vi.fn()} />);

        expect(screen.getByRole('button', { name: 'Proceed' })).toBeDisabled();
    });

    it('enables Proceed and calls onProceed when seats, boarding and drop are set', () => {
        const onProceed = vi.fn();
        render(
            <BookingSummary totalAmount={950} selectedSeats={['L1']} boardingPoint={boarding} dropPoint={drop} onProceed={onProceed} />,
        );

        const btn = screen.getByRole('button', { name: 'Proceed' });
        expect(btn).toBeEnabled();
        fireEvent.click(btn);
        expect(onProceed).toHaveBeenCalledTimes(1);
    });
});
