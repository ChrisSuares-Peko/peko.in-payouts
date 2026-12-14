import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FssaiFoodProduct } from '../../../apis/fssai';
import FssaiFoodProductModal from '../../../components/fssai/FssaiFoodProductModal';

const product = (id: string, name: string): FssaiFoodProduct => ({
    id,
    name,
    foodCategoryGroup: 'G',
    foodSubCategory: 'S',
    fssrNumber: '1.1',
});

const milk = product('F-1', 'Milk');
const bread = product('F-2', 'Bread');
const cheese = product('F-3', 'Cheese');

const onSearch = vi.fn();
const onConfirm = vi.fn();
const onClose = vi.fn();

type Props = Parameters<typeof FssaiFoodProductModal>[0];

const baseProps: Props = {
    open: true,
    selectedProducts: [],
    searchResults: [],
    isSearching: false,
    onSearch,
    onClose,
    onConfirm,
};

const productNames = () => screen.getAllByRole('checkbox').map((cb) => within(cb.closest('label') as HTMLElement).getAllByText(/./)[0].textContent);

const toggle = (name: string) =>
    fireEvent.click(within(screen.getByText(name).closest('label') as HTMLElement).getByRole('checkbox'));

// The modal shows a spinner until the parent reports a search for this open has started, then
// shows rows once it finishes — this replays that parent lifecycle.
const renderWithResults = (props: Partial<Props>) => {
    const view = render(<FssaiFoodProductModal {...baseProps} {...props} isSearching />);
    view.rerender(<FssaiFoodProductModal {...baseProps} {...props} isSearching={false} />);
    return view;
};

vi.setConfig({ testTimeout: 30000 });

describe('FssaiFoodProductModal', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('debounces the search by 300ms', () => {
        render(<FssaiFoodProductModal {...baseProps} />);

        fireEvent.change(screen.getByPlaceholderText(/Search by product name/), { target: { value: 'mil' } });
        act(() => vi.advanceTimersByTime(299));
        expect(onSearch).not.toHaveBeenCalledWith('mil');

        act(() => vi.advanceTimersByTime(1));
        expect(onSearch).toHaveBeenCalledWith('mil');
    });

    it('keeps the spinner until a search for this open has started', () => {
        render(<FssaiFoodProductModal {...baseProps} searchResults={[bread]} />);

        expect(screen.queryByText('Bread')).not.toBeInTheDocument();
        expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    });

    it('pins already selected products above search results without duplicates', () => {
        renderWithResults({ selectedProducts: [cheese], searchResults: [milk, cheese, bread] });

        expect(productNames()).toEqual(['Cheese', 'Milk', 'Bread']);
    });

    it('shows an empty state when the search finds nothing', () => {
        renderWithResults({});
        expect(screen.getByText('No matches found')).toBeInTheDocument();
    });

    it('confirms the toggled selection and closes', () => {
        renderWithResults({ selectedProducts: [cheese], searchResults: [milk] });

        toggle('Cheese');
        toggle('Milk');
        expect(screen.getByText('1 selected')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Confirm selection' }));

        expect(onConfirm).toHaveBeenCalledWith([milk]);
        expect(onClose).toHaveBeenCalled();
    });

    it('clears every pick', () => {
        renderWithResults({ selectedProducts: [cheese, milk] });

        fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
        fireEvent.click(screen.getByRole('button', { name: 'Confirm selection' }));

        expect(onConfirm).toHaveBeenCalledWith([]);
    });

    it('closes without confirming on cancel', () => {
        renderWithResults({ selectedProducts: [cheese], searchResults: [milk] });

        toggle('Milk');
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));

        expect(onClose).toHaveBeenCalled();
        expect(onConfirm).not.toHaveBeenCalled();
    });
});
