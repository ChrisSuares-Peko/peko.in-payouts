import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import SearchBus from '../../../components/landingPage/SearchBus';
import { setSearchCities } from '../../../slices/busTicketSlice';

const dispatchMock = vi.hoisted(() => vi.fn());
const navigateMock = vi.hoisted(() => vi.fn());
const cityOptions = vi.hoisted(() => ({
    current: [] as { label: string; value: number; state: string; lowerLabel: string }[],
}));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => dispatchMock,
    useAppSelector: (sel: (s: any) => unknown) => sel({ reducer: { auth: { id: 1, role: 'corporate' } } }),
}));

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return { ...actual, useNavigate: () => navigateMock };
});

vi.mock('../../../hooks/useSearchCityApi', () => ({
    default: () => ({ isLoading: false, options: cityOptions.current }),
}));

const city = (value: number, label: string, state: string) => ({ value, label, state, lowerLabel: label.toLowerCase() });

const CITIES = [
    city(1, 'Bangalore', 'Karnataka'),
    city(2, 'Chennai', 'Tamil Nadu'),
    city(3, 'Mumbai', 'Maharashtra'),
    city(4, 'Agra', 'Uttar Pradesh'),
    city(5, 'Rajkot', 'Gujarat'),
    city(6, 'Hyderabad', 'Telangana'),
    city(7, 'Ahmedabad (Paldi)', 'Gujarat'),
];

const getInputs = () => screen.getAllByRole('combobox') as HTMLInputElement[];

const pickCity = (input: HTMLInputElement, query: string, optionText: string) => {
    fireEvent.change(input, { target: { value: query } });
    fireEvent.click(screen.getAllByText(optionText).at(-1)!);
};

const clickSearch = () => fireEvent.click(screen.getByRole('button', { name: 'Search Buses' }));

const optionTexts = () => Array.from(document.querySelectorAll('.ant-select-item-option')).map(el => el.textContent);

describe('SearchBus', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        cityOptions.current = CITIES;
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(2027, 2, 15, 10, 0, 0));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('defaults the departure date to today and shows the weekday', () => {
        render(<SearchBus />);

        expect(screen.getByDisplayValue('15 Mar 2027')).toBeInTheDocument();
        expect(screen.getByText('Monday')).toBeInTheDocument();
    });

    it('navigates to Manage Bookings', () => {
        render(<SearchBus />);

        fireEvent.click(screen.getByRole('button', { name: 'Manage Booking' }));

        expect(navigateMock).toHaveBeenCalledWith('/corporate-travel/bus/manage-bookings');
    });

    it('asks for a departure city when none is selected', () => {
        render(<SearchBus />);

        clickSearch();

        expect(dispatchMock).toHaveBeenCalledWith(showToast({ description: 'Please select a departure city.', variant: 'error' }));
        expect(navigateMock).not.toHaveBeenCalled();
    });

    it('asks for a destination city when only the origin is selected', () => {
        render(<SearchBus />);

        pickCity(getInputs()[0], 'bang', 'Bangalore, Karnataka');
        clickSearch();

        expect(dispatchMock).toHaveBeenCalledWith(showToast({ description: 'Please select a destination city.', variant: 'error' }));
        expect(navigateMock).not.toHaveBeenCalled();
    });

    it('rejects identical origin and destination', () => {
        render(<SearchBus />);

        const [fromInput, toInput] = getInputs();
        pickCity(fromInput, 'chen', 'Chennai, Tamil Nadu');
        pickCity(toInput, 'chen', 'Chennai, Tamil Nadu');
        clickSearch();

        expect(dispatchMock).toHaveBeenCalledWith(
            showToast({ description: 'Departure and destination cities cannot be the same.', variant: 'error' }),
        );
        expect(navigateMock).not.toHaveBeenCalled();
    });

    it('asks for a date when the date is cleared', () => {
        render(<SearchBus />);

        const [fromInput, toInput] = getInputs();
        pickCity(fromInput, 'bang', 'Bangalore, Karnataka');
        pickCity(toInput, 'chen', 'Chennai, Tamil Nadu');
        const clear = document.querySelector('.ant-picker-clear') as HTMLElement;
        fireEvent.mouseDown(clear);
        fireEvent.mouseUp(clear);
        fireEvent.click(clear);

        expect(screen.queryByText('Monday')).not.toBeInTheDocument();
        clickSearch();

        expect(dispatchMock).toHaveBeenCalledWith(showToast({ description: 'Please select departure date.', variant: 'error' }));
        expect(navigateMock).not.toHaveBeenCalled();
    });

    it('dispatches the search cities and navigates to results on a valid search', () => {
        render(<SearchBus />);

        const [fromInput, toInput] = getInputs();
        pickCity(fromInput, 'bang', 'Bangalore, Karnataka');
        pickCity(toInput, 'chen', 'Chennai, Tamil Nadu');
        expect(fromInput).toHaveValue('Bangalore, Karnataka');
        expect(toInput).toHaveValue('Chennai, Tamil Nadu');
        clickSearch();

        expect(dispatchMock).toHaveBeenCalledWith(
            setSearchCities({
                sourceId: '1',
                destinationId: '2',
                from: 'Bangalore, Karnataka',
                to: 'Chennai, Tamil Nadu',
                doj: '15 March 2027',
            }),
        );
        expect(navigateMock).toHaveBeenCalledWith('/corporate-travel/bus/search-results');
    });

    it('forgets the selected city when the input is cleared', () => {
        render(<SearchBus />);

        const [fromInput, toInput] = getInputs();
        pickCity(fromInput, 'bang', 'Bangalore, Karnataka');
        pickCity(toInput, 'chen', 'Chennai, Tamil Nadu');
        fireEvent.change(fromInput, { target: { value: '' } });
        clickSearch();

        expect(dispatchMock).toHaveBeenCalledWith(showToast({ description: 'Please select a departure city.', variant: 'error' }));
    });

    it('forgets the destination when its input is cleared', () => {
        render(<SearchBus />);

        const [fromInput, toInput] = getInputs();
        pickCity(fromInput, 'bang', 'Bangalore, Karnataka');
        pickCity(toInput, 'chen', 'Chennai, Tamil Nadu');
        fireEvent.change(toInput, { target: { value: '' } });
        clickSearch();

        expect(dispatchMock).toHaveBeenCalledWith(showToast({ description: 'Please select a destination city.', variant: 'error' }));
    });

    it('shows popular cities in priority order when the field is focused empty', () => {
        render(<SearchBus />);

        fireEvent.mouseDown(getInputs()[0]);

        expect(screen.getByText('Popular Cities')).toBeInTheDocument();
        expect(optionTexts()).toEqual(['Bangalore, Karnataka', 'Chennai, Tamil Nadu', 'Hyderabad, Telangana', 'Mumbai, Maharashtra']);
    });

    it('ranks cities starting with the query before those merely containing it', () => {
        render(<SearchBus />);

        fireEvent.change(getInputs()[1], { target: { value: 'ra' } });

        // Rajkot starts with "ra"; Agra and Hyderabad only contain it (original order kept)
        expect(optionTexts()).toEqual(['Rajkot, Gujarat', 'Agra, Uttar Pradesh', 'Hyderabad, Telangana']);
    });

    it('ignores bracketed suffixes when matching city names', () => {
        render(<SearchBus />);

        fireEvent.change(getInputs()[0], { target: { value: 'paldi' } });

        expect(optionTexts()).toEqual([]);
        fireEvent.change(getInputs()[0], { target: { value: 'ahmed' } });
        expect(optionTexts()).toEqual(['Ahmedabad (Paldi), Gujarat']);
    });
});
