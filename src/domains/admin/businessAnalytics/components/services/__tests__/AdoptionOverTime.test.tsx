import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ActivityBucket, ServiceDetail, ServicePeriod } from '../../../types';
import AdoptionOverTime from '../AdoptionOverTime';

const bucket = (start: string, label: string, totalCustomers: number): ActivityBucket => ({
    start,
    label,
    fullLabel: label,
    sources: [{ source: 'Direct', newCustomers: 0, transactions: 0, amount: 0, totalCustomers }],
});

const detail: ServiceDetail = {
    kind: 'service',
    id: '46',
    key: 'service:46',
    name: 'Electricity Bill',
    category: 'Bills & utilities',
    typeLabel: 'service',
    measure: 'gmv',
    totalCustomersOnPeko: 1212,
    sources: [{ source: 'Direct', totalCustomers: 87, activeCustomers: 20 }],
    series: {
        day: [bucket('2026-11-19', '19 Nov', 86), bucket('2026-11-20', '20 Nov', 87)],
        week: [bucket('2026-11-09', '9 Nov', 86), bucket('2026-11-16', '16 Nov', 87)],
        month: [bucket('2026-10-01', 'Oct 26', 72), bucket('2026-11-01', 'Nov 26', 87)],
        year: [bucket('2025-01-01', '2025', 27), bucket('2026-01-01', '2026', 87)],
    },
};

const renderCard = (period: ServicePeriod) => {
    const onPeriodChange = vi.fn();
    render(
        <AdoptionOverTime
            index={5}
            detail={detail}
            period={period}
            onPeriodChange={onPeriodChange}
        />
    );
    return onPeriodChange;
};

describe('AdoptionOverTime', { timeout: 20000 }, () => {
    it('offers the four periods on the card and marks the one in use', () => {
        renderCard('day');

        expect(
            screen.getByText('Electricity Bill · customer adoption · last 30 days')
        ).toBeInTheDocument();
        ['Daily', 'Weekly', 'Monthly', 'Yearly'].forEach(label =>
            expect(screen.getByText(label)).toBeInTheDocument()
        );
        expect(screen.getByText('Daily').closest('.ant-segmented-item')).toHaveClass(
            'ant-segmented-item-selected'
        );
    });

    it('asks for the period picked on the card', () => {
        const onPeriodChange = renderCard('day');

        fireEvent.click(screen.getByText('Monthly'));

        expect(onPeriodChange).toHaveBeenCalledWith('month');
    });

    it('summarises the period it is given', () => {
        renderCard('month');

        expect(
            screen.getByText('Electricity Bill · customer adoption · last 12 months')
        ).toBeInTheDocument();
        expect(
            screen.getByText('Grew from 72 to 87 customers (▲ 21%) · adoption rate now 7.2%')
        ).toBeInTheDocument();
    });
});
