import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import TimeComponent from '../../components/TimeComponent';

describe('TimeComponent', () => {
    const mockHandleTimeChange = vi.fn();
    const mockHandleWeekChange = vi.fn();

    beforeEach(() => {
        mockHandleTimeChange.mockClear();
        mockHandleWeekChange.mockClear();
    });

    const renderComponent = (props = {}) =>
        render(
            <TimeComponent
                timeVal="12:30"
                handleTimeChange={mockHandleTimeChange}
                week
                handleWeekChange={mockHandleWeekChange}
                WeekVal="1"
                {...props}
            />
        );

    it('labels the day and the time, naming the time zone', () => {
        renderComponent();
        expect(screen.getByText('Day of the week')).toBeInTheDocument();
        expect(screen.getByText('Time (IST)')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Pick a time')).toBeInTheDocument();
    });

    it('calls handleWeekChange when a new week day is selected', async () => {
        renderComponent();
        const select = screen.getByRole('combobox'); // AntD Select component
        fireEvent.mouseDown(select);

        const option = await screen.findByText('Tuesday');
        fireEvent.click(option);

        expect(mockHandleWeekChange).toHaveBeenCalledWith('2', {
            label: 'Tuesday',
            value: '2',
        });
    });

    it('displays the saved week day by name', () => {
        renderComponent();
        expect(screen.getByText('Monday')).toBeInTheDocument();
    });

    it('hides the week day for schedules that do not need one', () => {
        renderComponent({ week: false });
        expect(screen.queryByText('Day of the week')).toBeNull();
        expect(screen.getByText('Time (IST)')).toBeInTheDocument();
    });
});
