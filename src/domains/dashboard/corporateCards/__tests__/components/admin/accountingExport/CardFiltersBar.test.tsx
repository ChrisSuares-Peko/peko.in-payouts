import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import CardFiltersBar from '../../../../components/admin/accountingExport/CardFiltersBar';

const filters = {
    from: '2026-11-01',
    to: '2026-11-30',
    category: '',
    paymentMode: '' as const,
    cardLast4: '',
    userId: '',
    search: '',
};

const renderBar = () => {
    const onChange = vi.fn();
    const onSearchChange = vi.fn();
    const onReset = vi.fn();
    render(
        <CardFiltersBar
            filters={filters}
            searchText=""
            categories={['Food & Dining', 'Fuel']}
            cards={[{ last4: '1234', holderId: '42', holderName: 'Asha' }]}
            members={[{ userId: '42', name: 'Asha' }]}
            onChange={onChange}
            onSearchChange={onSearchChange}
            onReset={onReset}
        />
    );
    return { onChange, onSearchChange, onReset };
};

const selectInput = (label: string) =>
    screen.getAllByLabelText(label).find(element => element.tagName === 'INPUT') as HTMLElement;

beforeEach(() => vi.clearAllMocks());

describe('CardFiltersBar', () => {
    it('filters by card and member', () => {
        const { onChange } = renderBar();

        fireEvent.mouseDown(selectInput('Card'));

        fireEvent.click(screen.getByText('•••• 1234 · Asha'));
        expect(onChange).toHaveBeenCalledWith({ cardLast4: '1234' });

        fireEvent.mouseDown(selectInput('Member'));

        fireEvent.click(screen.getAllByText('Asha').at(-1)!);
        expect(onChange).toHaveBeenCalledWith({ userId: '42' });
    }, 15000);

    it('filters by category, searches merchants and resets', () => {
        const { onChange, onSearchChange, onReset } = renderBar();

        fireEvent.mouseDown(selectInput('Category'));

        fireEvent.click(screen.getByText('Fuel'));
        expect(onChange).toHaveBeenCalledWith({ category: 'Fuel' });

        fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'swig' } });
        expect(onSearchChange).toHaveBeenCalledWith('swig');

        fireEvent.click(screen.getByText('Reset').closest('button') as HTMLButtonElement);

        expect(onReset).toHaveBeenCalled();
    }, 15000);
});
