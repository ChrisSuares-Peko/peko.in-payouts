import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SeatMap from '../../components/SeatMap';
import type { DeckRow, Seat, SeatStatus } from '../../utils/mapTripDetails';

const seat = (id: string, number: string, status: SeatStatus, price: number, width = 1): Seat =>
    ({ id, number, status, price, width, length: 1 });

// lower deck min price is 400 (the sold seat) so no seat label collides with the filter label
const LOWER: DeckRow[] = [
    { row: 1, cols: { 0: seat('a1', '1A', 'available', 500), 1: seat('s1', '2A', 'sold', 400) } },
    { row: 2, cols: { 0: seat('f1', '3A', 'female', 600), 1: seat('m1', '4A', 'male', 700) } },
];
const UPPER: DeckRow[] = [
    { row: 1, cols: { 0: seat('u1', 'U9', 'available', 800) } },
];

const seatButtonByNumber = (num: string) => screen.getByText(num).closest('[role="button"]') as HTMLElement;
const seatButtonByPrice = (price: string) =>
    screen.getByText(price).parentElement!.querySelector('[role="button"]') as HTMLElement;
const deckWrapper = (title: string) => screen.getByText(title).closest('div[style*="opacity"]') as HTMLElement;
const filterButton = (label: string) => screen.getByText(label).closest('[role="button"]') as HTMLElement;

describe('SeatMap', () => {
    it('renders both decks, the driver marker and the legend', () => {
        render(<SeatMap selectedSeats={[]} onSeatToggle={vi.fn()} lowerDeck={LOWER} upperDeck={UPPER} />);

        expect(screen.getByText('Lower deck')).toBeInTheDocument();
        expect(screen.getByText('Upper deck')).toBeInTheDocument();
        expect(screen.getByText('Driver')).toBeInTheDocument();
        expect(screen.getByAltText('driver')).toBeInTheDocument();
        ['Available', 'Selected', 'Female', 'Male'].forEach(l => expect(screen.getByText(l)).toBeInTheDocument());
        // "Sold" is both a legend label and the sold seat's caption
        expect(screen.getAllByText('Sold')).toHaveLength(2);
    });

    it('builds price filters from each deck minimum price', () => {
        render(<SeatMap selectedSeats={[]} onSeatToggle={vi.fn()} lowerDeck={LOWER} upperDeck={UPPER} />);

        expect(screen.getByText('All')).toBeInTheDocument();
        expect(screen.getByText('Lower')).toBeInTheDocument();
        expect(screen.getByText('₹400')).toBeInTheDocument();
        expect(screen.getByText('Upper')).toBeInTheDocument();
        // ₹800 is both the upper filter sub-label and the U9 seat price
        expect(screen.getAllByText('₹800')).toHaveLength(2);
    });

    it('falls back to the built-in demo layout when no decks are passed', () => {
        render(<SeatMap selectedSeats={[]} onSeatToggle={vi.fn()} />);

        expect(screen.getByText('Lower deck')).toBeInTheDocument();
        expect(screen.getByText('Upper deck')).toBeInTheDocument();
        expect(screen.getByText('Lower')).toBeInTheDocument();
        expect(screen.getByText('Upper')).toBeInTheDocument();
    });

    it('hides the upper deck and its filter when the upper deck is empty', () => {
        render(<SeatMap selectedSeats={[]} onSeatToggle={vi.fn()} lowerDeck={LOWER} upperDeck={[]} />);

        expect(screen.queryByText('Upper deck')).not.toBeInTheDocument();
        expect(screen.queryByText('Upper')).not.toBeInTheDocument();
        expect(screen.getByText('Lower deck')).toBeInTheDocument();
    });

    it('hides the lower deck and its filter when the lower deck is empty', () => {
        render(<SeatMap selectedSeats={[]} onSeatToggle={vi.fn()} lowerDeck={[]} upperDeck={UPPER} />);

        expect(screen.queryByText('Lower deck')).not.toBeInTheDocument();
        expect(screen.queryByText('Lower')).not.toBeInTheDocument();
        expect(screen.queryByText('Driver')).not.toBeInTheDocument();
    });

    it('calls onSeatToggle with id, price, name and ladiesSeat=false for an available seat', () => {
        const onSeatToggle = vi.fn();
        render(<SeatMap selectedSeats={[]} onSeatToggle={onSeatToggle} lowerDeck={LOWER} upperDeck={UPPER} />);

        fireEvent.click(seatButtonByNumber('1A'));

        expect(onSeatToggle).toHaveBeenCalledWith('a1', 500, '1A', false);
    });

    it('flags a female seat as a ladies seat when toggled', () => {
        const onSeatToggle = vi.fn();
        render(<SeatMap selectedSeats={[]} onSeatToggle={onSeatToggle} lowerDeck={LOWER} upperDeck={UPPER} />);

        fireEvent.click(seatButtonByPrice('₹600'));

        expect(onSeatToggle).toHaveBeenCalledWith('f1', 600, '3A', true);
    });

    it('passes ladiesSeat=false for a male seat', () => {
        const onSeatToggle = vi.fn();
        render(<SeatMap selectedSeats={[]} onSeatToggle={onSeatToggle} lowerDeck={LOWER} upperDeck={UPPER} />);

        fireEvent.click(seatButtonByPrice('₹700'));

        expect(onSeatToggle).toHaveBeenCalledWith('m1', 700, '4A', false);
    });

    it('does not allow toggling a sold seat by click or keyboard', () => {
        const onSeatToggle = vi.fn();
        render(<SeatMap selectedSeats={[]} onSeatToggle={onSeatToggle} lowerDeck={LOWER} upperDeck={UPPER} />);

        const sold = seatButtonByNumber('2A');
        expect(sold).toHaveAttribute('tabindex', '-1');
        expect(sold).toHaveStyle({ cursor: 'not-allowed' });
        fireEvent.click(sold);
        fireEvent.keyDown(sold, { key: 'Enter' });

        expect(onSeatToggle).not.toHaveBeenCalled();
    });

    it('toggles a seat with Enter and Space keys but ignores other keys', () => {
        const onSeatToggle = vi.fn();
        render(<SeatMap selectedSeats={[]} onSeatToggle={onSeatToggle} lowerDeck={LOWER} upperDeck={UPPER} />);

        const btn = seatButtonByNumber('U9');
        fireEvent.keyDown(btn, { key: 'Enter' });
        fireEvent.keyDown(btn, { key: ' ' });
        fireEvent.keyDown(btn, { key: 'a' });

        expect(onSeatToggle).toHaveBeenCalledTimes(2);
        expect(onSeatToggle).toHaveBeenCalledWith('u1', 800, 'U9', false);
    });

    it('shows gender icons instead of the seat number for unselected female/male seats', () => {
        render(<SeatMap selectedSeats={[]} onSeatToggle={vi.fn()} lowerDeck={LOWER} upperDeck={UPPER} />);

        expect(screen.queryByText('3A')).not.toBeInTheDocument();
        expect(screen.queryByText('4A')).not.toBeInTheDocument();
        expect(seatButtonByPrice('₹600').querySelector('.anticon-woman')).toBeInTheDocument();
        expect(seatButtonByPrice('₹700').querySelector('.anticon-man')).toBeInTheDocument();
    });

    it('shows the seat number with selected styling once a gendered seat is selected', () => {
        render(<SeatMap selectedSeats={['m1']} onSeatToggle={vi.fn()} lowerDeck={LOWER} upperDeck={UPPER} />);

        const btn = seatButtonByNumber('4A');
        expect(btn.querySelector('.anticon-man')).not.toBeInTheDocument();
        expect(btn).toHaveStyle({ background: '#81CF92' });
    });

    it('uses the selected style for selected seats and the available style otherwise', () => {
        render(<SeatMap selectedSeats={['a1']} onSeatToggle={vi.fn()} lowerDeck={LOWER} upperDeck={UPPER} />);

        expect(seatButtonByNumber('1A')).toHaveStyle({ background: '#81CF92' });
        expect(seatButtonByNumber('U9')).toHaveStyle({ background: '#ffffff' });
    });

    it('renders sleeper seats (width 2) taller than seater seats', () => {
        const sleeperDeck: DeckRow[] = [{ row: 1, cols: { 0: seat('z1', 'Z1', 'available', 1200, 2) } }];
        render(<SeatMap selectedSeats={[]} onSeatToggle={vi.fn()} lowerDeck={sleeperDeck} upperDeck={UPPER} />);

        expect(seatButtonByNumber('Z1')).toHaveStyle({ height: '82px', width: '44px' });
        expect(seatButtonByNumber('U9')).toHaveStyle({ height: '44px', width: '44px' });
    });

    it('labels columns alphabetically and leaves empty cells where a row has no seat', () => {
        const sparse: DeckRow[] = [
            { row: 1, cols: { 0: seat('p1', 'P1', 'available', 300), 3: seat('p2', 'P2', 'available', 300) } },
            { row: 2, cols: { 0: seat('p3', 'P3', 'available', 300) } },
        ];
        render(<SeatMap selectedSeats={[]} onSeatToggle={vi.fn()} lowerDeck={sparse} upperDeck={[]} />);

        expect(screen.getByText('A')).toBeInTheDocument();
        expect(screen.getByText('B')).toBeInTheDocument();
        expect(screen.queryByText('C')).not.toBeInTheDocument();
        // aisle gap: column 3 is not adjacent to column 0
        expect(screen.getByText('B').parentElement).toHaveStyle({ marginLeft: '10px' });
        expect(screen.getByText('A').parentElement).toHaveStyle({ marginLeft: '0px' });
        // three seats -> three seat buttons (+ All/Lower filters)
        expect(screen.getAllByText('₹300')).toHaveLength(4);
    });

    it('dims the upper deck and greys the Upper filter when Lower is chosen', () => {
        render(<SeatMap selectedSeats={[]} onSeatToggle={vi.fn()} lowerDeck={LOWER} upperDeck={UPPER} />);

        fireEvent.click(filterButton('Lower'));

        expect(deckWrapper('Upper deck')).toHaveStyle({ opacity: '0.3', pointerEvents: 'none' });
        expect(deckWrapper('Lower deck')).toHaveStyle({ opacity: '1', pointerEvents: 'auto' });
        expect(filterButton('Upper')).toHaveStyle({ opacity: '0.35' });
        expect(filterButton('All')).toHaveStyle({ opacity: '1' });
    });

    it('dims the lower deck when Upper is chosen via keyboard and restores both on All', () => {
        render(<SeatMap selectedSeats={[]} onSeatToggle={vi.fn()} lowerDeck={LOWER} upperDeck={UPPER} />);

        fireEvent.keyDown(filterButton('Upper'), { key: 'Enter' });
        expect(deckWrapper('Lower deck')).toHaveStyle({ opacity: '0.3' });
        expect(deckWrapper('Upper deck')).toHaveStyle({ opacity: '1' });
        expect(filterButton('Lower')).toHaveStyle({ opacity: '0.35' });

        fireEvent.keyDown(filterButton('All'), { key: ' ' });
        expect(deckWrapper('Lower deck')).toHaveStyle({ opacity: '1' });
        expect(deckWrapper('Upper deck')).toHaveStyle({ opacity: '1' });
    });
});
