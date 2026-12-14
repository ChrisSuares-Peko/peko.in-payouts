import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import SchedulerCard from '../../components/SchedulerCard';
import UseShedulerData from '../../hooks/UseShedulerData';

vi.mock('../../hooks/UseShedulerData');

const mockStore = configureStore();
const store = mockStore({});

const mockUseShedulerData = {
    validateAddEmail: vi.fn(),
    validateAndAddEmail: vi.fn(),
    handleInputChange: vi.fn(),
    handleSwitchChange: vi.fn(),
    isValidEmail: vi.fn(),
    handleTagClose: vi.fn(),
    handleTimeChange: vi.fn(),
    handleWeekChange: vi.fn(),
    active: true,
    timeVal: '10:00',
    inputValue: '',
    values: ['test@example.com'],
    WeekVal: '1',
};

beforeEach(() => {
    vi.clearAllMocks();
    (UseShedulerData as unknown as any).mockReturnValue(mockUseShedulerData);
});

describe('SchedulerCard Component', () => {
    const mockProps = {
        email: ['test@example.com'],
        isActive: true,
        scheduledTime: '10:00',
        title: 'Weekly Scheduler',
        scheduledDay: '1',
        handleUpdateBtn: vi.fn(),
    };

    const renderCard = (props = {}) =>
        render(
            <Provider store={store}>
                <SchedulerCard {...mockProps} {...props} />
            </Provider>
        );

    it('names the schedule in plain words and says when it goes out and what it covers', () => {
        renderCard();

        expect(screen.getByText('Weekly report')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Sent once a week on the day and time you pick, with the previous 7 days of transactions.'
            )
        ).toBeInTheDocument();
        expect(
            screen.getByText('Sends every Monday at 10:00 AM IST to 1 recipient.')
        ).toBeInTheDocument();
        expect(screen.getByText('On')).toBeInTheDocument();
        expect(screen.getByText('Day of the week')).toBeInTheDocument();
        expect(screen.getByText('Time (IST)')).toBeInTheDocument();
        expect(screen.getByText('Recipients (1)')).toBeInTheDocument();
        expect(screen.getByText('Saved changes apply from the next send.')).toBeInTheDocument();
    });

    it('toggles the switch correctly', () => {
        renderCard();

        const toggleSwitch = screen.getByRole('switch');
        expect(toggleSwitch).toBeChecked();

        fireEvent.click(toggleSwitch);
        expect(mockUseShedulerData.handleSwitchChange).toHaveBeenCalled();
    });

    it('calls handleUpdateBtn when clicking Save changes', () => {
        renderCard();

        fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

        expect(mockUseShedulerData.validateAndAddEmail).toHaveBeenCalled();
    });

    it('disables Save changes when inactive and explains how to start', () => {
        (UseShedulerData as unknown as any).mockReturnValue({
            ...mockUseShedulerData,
            active: false,
        });
        renderCard({ isActive: false });

        expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled();
        expect(screen.getByText('Off')).toBeInTheDocument();
        expect(
            screen.getByText('This schedule is off. Switch it on to start sending.')
        ).toBeInTheDocument();
    });

    it('asks for a send time first when none is picked', () => {
        (UseShedulerData as unknown as any).mockReturnValue({
            ...mockUseShedulerData,
            active: false,
            timeVal: '',
            values: [],
        });
        renderCard({ isActive: false, scheduledTime: '', email: [] });

        expect(screen.getByText('Pick a send time to set this schedule.')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Pick a send time, then switch the schedule on. Recipients can be added once it is on.'
            )
        ).toBeInTheDocument();
    });

    it('does not show the weekday picker for a daily report', () => {
        renderCard({ title: 'Daily Scheduler' });

        expect(screen.getByText('Daily report')).toBeInTheDocument();
        expect(screen.queryByText('Day of the week')).toBeNull();
        expect(
            screen.getByText('Sends every day at 10:00 AM IST to 1 recipient.')
        ).toBeInTheDocument();
    });
});
