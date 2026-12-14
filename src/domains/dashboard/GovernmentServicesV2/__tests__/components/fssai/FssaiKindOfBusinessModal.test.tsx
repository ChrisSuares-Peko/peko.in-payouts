import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FssaiKindOfBusinessRow } from '../../../apis/fssai';
import FssaiKindOfBusinessModal from '../../../components/fssai/FssaiKindOfBusinessModal';

const rows: FssaiKindOfBusinessRow[] = [
    { id: 'dairy', type: 'Manufacturing', category: 'Dairy units', tier: 't' },
    { id: 'retailer', type: 'Trade/Retail', category: 'Retailer', tier: 't' },
    { id: 'hotel', type: 'Food services', category: 'Hotel', tier: 't' },
];

const onConfirm = vi.fn();
const onClose = vi.fn();

const renderModal = (selectedIds: string[] = []) =>
    render(<FssaiKindOfBusinessModal open selectedIds={selectedIds} rows={rows} onClose={onClose} onConfirm={onConfirm} />);

const categoryOrder = () =>
    screen.getAllByRole('checkbox').map((checkbox) => checkbox.closest('label')?.textContent?.split('Fssai')[0]);

const toggle = (category: string) =>
    fireEvent.click(within(screen.getByText(category).closest('label') as HTMLElement).getByRole('checkbox'));

vi.setConfig({ testTimeout: 30000 });

describe('FssaiKindOfBusinessModal', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('lists previously selected categories first', () => {
        renderModal(['hotel']);
        expect(categoryOrder()).toEqual(['Hotel', 'Dairy units', 'Retailer']);
    });

    it('does not reorder rows while toggling', () => {
        renderModal(['hotel']);

        toggle('Retailer');

        expect(categoryOrder()).toEqual(['Hotel', 'Dairy units', 'Retailer']);
    });

    it('filters by category case-insensitively', () => {
        renderModal();

        fireEvent.change(screen.getByPlaceholderText('Search …'), { target: { value: '  HOT ' } });

        expect(categoryOrder()).toEqual(['Hotel']);
    });

    it('shows an empty state when nothing matches', () => {
        renderModal();
        fireEvent.change(screen.getByPlaceholderText('Search …'), { target: { value: 'zzz' } });
        expect(screen.getByText('No matches found')).toBeInTheDocument();
    });

    it('confirms the toggled selection and closes', () => {
        renderModal(['hotel']);

        toggle('Hotel');
        toggle('Dairy units');
        expect(screen.getByText('1 selected')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Confirm selection' }));

        expect(onConfirm).toHaveBeenCalledWith(['dairy']);
        expect(onClose).toHaveBeenCalled();
    });

    it('clears every pick', () => {
        renderModal(['hotel', 'dairy']);

        fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
        fireEvent.click(screen.getByRole('button', { name: 'Confirm selection' }));

        expect(onConfirm).toHaveBeenCalledWith([]);
    });

    it('closes without confirming on cancel', () => {
        renderModal(['hotel']);

        toggle('Retailer');
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));

        expect(onClose).toHaveBeenCalled();
        expect(onConfirm).not.toHaveBeenCalled();
    });
});
