import '@testing-library/jest-dom/vitest';

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Header from '../../components/paymentLinks/Header';

vi.mock('@src/hooks/useScreenSize', () => ({ default: () => ({ xs: false }) }));

const STATUS_OPTIONS = [
    { value: 'pending', label: 'Pending' },
    { value: 'partially_paid', label: 'Partially paid' },
];

const renderHeader = (overrides: Record<string, unknown> = {}) => {
    const props = {
        handleSearch: vi.fn(),
        searchText: '',
        handleDateChange: vi.fn(),
        handleFromChange: vi.fn(),
        handleToChange: vi.fn(),
        from: '2026-11-10',
        to: '2026-12-10',
        dropDownData: undefined,
        handleChangeFilters: vi.fn(),
        handleCategoryFilters: vi.fn(),
        setSearchText: vi.fn(),
        handleDownloadReport: vi.fn(),
        statusOptions: STATUS_OPTIONS,
        statusOptionsLoading: false,
        ...overrides,
    };
    const view = render(<Header {...props} />);
    return { props, view };
};

describe('Payment links report status filter', () => {
    it('shows a placeholder until the status choices arrive', () => {
        const { view } = renderHeader({ statusOptions: [], statusOptionsLoading: true });

        expect(screen.queryByText('Select status')).not.toBeInTheDocument();
        expect(view.container.querySelector('.ant-skeleton-input')).not.toBeNull();
    });

    it('offers the choices the backend served and sends the one picked', async () => {
        const { props } = renderHeader();

        fireEvent.mouseDown(screen.getByText('Select status'));
        expect(await screen.findByTitle('Pending')).toBeInTheDocument();
        fireEvent.click(await screen.findByTitle('Partially paid'));

        expect(props.handleCategoryFilters).toHaveBeenCalledWith(
            'partially_paid',
            expect.objectContaining({ value: 'partially_paid' })
        );
    });
});
