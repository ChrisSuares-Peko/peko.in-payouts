import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import TableHeader from '../../../components/orderHistory/TableHeader';

const SEARCH_PLACEHOLDER = 'Search for Document';

describe('TableHeader Component', () => {
    it('renders the component correctly', () => {
        render(
            <TableHeader
                setSearchText={vi.fn()}
                searchText=""
                from="2024-01-01"
                to="2024-01-31"
                handleDateChange={vi.fn()}
                handleFromChange={vi.fn()}
                handleToChange={vi.fn()}
            />
        );

        expect(screen.getByText('eSign Status')).toBeInTheDocument();

        expect(screen.getByPlaceholderText(SEARCH_PLACEHOLDER)).toBeInTheDocument();
    });

    it('calls setSearchText when input value changes', () => {
        const mockSetSearchText = vi.fn();
        render(
            <TableHeader
                setSearchText={mockSetSearchText}
                searchText=""
                from="2024-01-01"
                to="2024-01-31"
                handleDateChange={vi.fn()}
                handleFromChange={vi.fn()}
                handleToChange={vi.fn()}
            />
        );

        const input = screen.getByPlaceholderText(SEARCH_PLACEHOLDER);

        fireEvent.change(input, { target: { value: 'Test Document' } });

        expect(mockSetSearchText).toHaveBeenCalledWith('Test Document');
    });

    it('clears search text when allowClear is clicked', () => {
        const mockSetSearchText = vi.fn();
        render(
            <TableHeader
                setSearchText={mockSetSearchText}
                searchText="Initial Text"
                from="2024-01-01"
                to="2024-01-31"
                handleDateChange={vi.fn()}
                handleFromChange={vi.fn()}
                handleToChange={vi.fn()}
            />
        );

        const input = screen.getByPlaceholderText(SEARCH_PLACEHOLDER);

        expect(input).toHaveValue('Initial Text');

        const clearIcon = document.querySelector('.ant-input-clear-icon') as HTMLElement;
        expect(clearIcon).toBeInTheDocument();
        fireEvent.click(clearIcon);

        expect(mockSetSearchText).toHaveBeenCalledWith('');
    });
});
