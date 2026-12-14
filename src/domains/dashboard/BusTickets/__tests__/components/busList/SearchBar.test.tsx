import { fireEvent, render, screen } from '@testing-library/react';
import dayjs from 'dayjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import SearchBar from '../../../components/busList/SearchBar';

const cityOptions = vi.hoisted(() => ({
    current: [] as { label: string; value: number; state: string; lowerLabel: string }[],
}));

vi.mock('../../../hooks/useSearchCityApi', () => ({
    default: () => ({ isLoading: false, options: cityOptions.current }),
}));

vi.mock('react-svg', () => ({
    ReactSVG: ({ onClick }: { onClick: () => void }) => (
        <button type="button" data-testid="swap-icon" onClick={onClick} aria-label="swap" />
    ),
}));

const city = (value: number, label: string, state: string) => ({ value, label, state, lowerLabel: label.toLowerCase() });

const CITIES = [
    city(1, 'Bangalore', 'Karnataka'),
    city(2, 'Chennai', 'Tamil Nadu'),
    city(3, 'Hyderabad', 'Telangana'),
    city(4, 'Agra', 'Uttar Pradesh'),
];

const getInputs = () => screen.getAllByRole('combobox') as HTMLInputElement[];

describe('SearchBar', () => {
    beforeEach(() => {
        cityOptions.current = CITIES;
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('prefills the from/to fields and parses the date', () => {
        render(<SearchBar from="Bangalore" to="Chennai" date="15 March 2027" fromId="1" toId="2" onSearch={vi.fn()} />);

        const [fromInput, toInput] = getInputs();
        expect(fromInput).toHaveValue('Bangalore');
        expect(toInput).toHaveValue('Chennai');
        expect(screen.getByDisplayValue('15 March 2027')).toBeInTheDocument();
        expect(screen.getByText(dayjs('2027-03-15').format('dddd'))).toBeInTheDocument();
    });

    it('accepts short month names in the incoming date', () => {
        render(<SearchBar from="A" to="B" date="5 Apr 2027" onSearch={vi.fn()} />);

        expect(screen.getByDisplayValue('5 April 2027')).toBeInTheDocument();
    });

    it('accepts ISO (YYYY-MM-DD) dates', () => {
        const onSearch = vi.fn();
        render(<SearchBar from="A" to="B" date="2027-03-15" onSearch={onSearch} />);

        fireEvent.click(screen.getByRole('button', { name: 'Search' }));

        expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ date: '15 March 2027' }));
    });

    it('falls back to today when the date cannot be parsed', () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(2027, 0, 20, 10, 0, 0));
        const onSearch = vi.fn();
        render(<SearchBar from="A" to="B" date="not a date" onSearch={onSearch} />);

        fireEvent.click(screen.getByRole('button', { name: 'Search' }));

        expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ date: '20 January 2027' }));
    });

    it('calls onSearch with trimmed city names, ids and the formatted date', () => {
        const onSearch = vi.fn();
        render(
            <SearchBar
                from="Bangalore, Karnataka"
                to="Chennai, Tamil Nadu"
                date="15 March 2027"
                fromId="1"
                toId="2"
                onSearch={onSearch}
            />,
        );

        fireEvent.click(screen.getByRole('button', { name: 'Search' }));

        expect(onSearch).toHaveBeenCalledWith({
            from: 'Bangalore',
            to: 'Chennai',
            fromId: '1',
            toId: '2',
            date: '15 March 2027',
        });
    });

    it('sends empty ids when none were provided', () => {
        const onSearch = vi.fn();
        render(<SearchBar from="Bangalore" to="Chennai" date="15 March 2027" onSearch={onSearch} />);

        fireEvent.click(screen.getByRole('button', { name: 'Search' }));

        expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ fromId: '', toId: '' }));
    });

    it('swaps origin and destination (names and ids)', () => {
        const onSearch = vi.fn();
        render(<SearchBar from="Bangalore" to="Chennai" date="15 March 2027" fromId="1" toId="2" onSearch={onSearch} />);

        fireEvent.click(screen.getByTestId('swap-icon'));

        const [fromInput, toInput] = getInputs();
        expect(fromInput).toHaveValue('Chennai');
        expect(toInput).toHaveValue('Bangalore');
        fireEvent.click(screen.getByRole('button', { name: 'Search' }));
        expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ from: 'Chennai', to: 'Bangalore', fromId: '2', toId: '1' }));
    });

    it('selecting a searched city updates the label and id used for search', () => {
        const onSearch = vi.fn();
        render(<SearchBar from="Bangalore" to="Chennai" date="15 March 2027" fromId="1" toId="2" onSearch={onSearch} />);

        const [fromInput] = getInputs();
        fireEvent.change(fromInput, { target: { value: 'hyd' } });
        fireEvent.click(screen.getAllByText('Hyderabad, Telangana').at(-1)!);

        expect(fromInput).toHaveValue('Hyderabad, Telangana');
        fireEvent.click(screen.getByRole('button', { name: 'Search' }));
        expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ from: 'Hyderabad', fromId: '3' }));
    });

    it('filters destination options by city name or state', () => {
        render(<SearchBar from="" to="" date="15 March 2027" onSearch={vi.fn()} />);

        const [, toInput] = getInputs();
        fireEvent.change(toInput, { target: { value: 'tamil' } });

        expect(screen.getAllByText('Chennai, Tamil Nadu').length).toBeGreaterThan(0);
        expect(screen.queryByText('Agra, Uttar Pradesh')).not.toBeInTheDocument();
        expect(screen.queryByText('Bangalore, Karnataka')).not.toBeInTheDocument();
    });

    it('selecting a destination updates the to id', () => {
        const onSearch = vi.fn();
        render(<SearchBar from="Bangalore" to="" date="15 March 2027" fromId="1" onSearch={onSearch} />);

        const [, toInput] = getInputs();
        fireEvent.change(toInput, { target: { value: 'agr' } });
        fireEvent.click(screen.getAllByText('Agra, Uttar Pradesh').at(-1)!);

        fireEvent.click(screen.getByRole('button', { name: 'Search' }));
        expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ to: 'Agra', toId: '4' }));
    });

    it('clears the city id when the input is emptied', () => {
        const onSearch = vi.fn();
        render(<SearchBar from="Bangalore" to="Chennai" date="15 March 2027" fromId="1" toId="2" onSearch={onSearch} />);

        const [fromInput, toInput] = getInputs();
        fireEvent.change(fromInput, { target: { value: '' } });
        fireEvent.change(toInput, { target: { value: '' } });
        fireEvent.click(screen.getByRole('button', { name: 'Search' }));

        expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ from: '', to: '', fromId: '', toId: '' }));
    });

    it('shows popular cities (in priority order) when the field is empty', () => {
        render(<SearchBar from="" to="" date="15 March 2027" onSearch={vi.fn()} />);

        const [fromInput] = getInputs();
        fireEvent.mouseDown(fromInput);

        expect(screen.getByText('Popular Cities')).toBeInTheDocument();
        const items = Array.from(document.querySelectorAll('.ant-select-item-option')).map(el => el.textContent);
        expect(items).toEqual(['Bangalore, Karnataka', 'Chennai, Tamil Nadu', 'Hyderabad, Telangana']);
    });

    it('falls back to the first cities when no popular city is known', () => {
        cityOptions.current = [city(9, 'Agra', 'Uttar Pradesh'), city(10, 'Ooty', 'Tamil Nadu')];
        render(<SearchBar from="" to="" date="15 March 2027" onSearch={vi.fn()} />);

        fireEvent.mouseDown(getInputs()[0]);

        const items = Array.from(document.querySelectorAll('.ant-select-item-option')).map(el => el.textContent);
        expect(items).toEqual(['Agra, Uttar Pradesh', 'Ooty, Tamil Nadu']);
    });
});
