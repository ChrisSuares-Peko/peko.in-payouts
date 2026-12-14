import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import BusSearchResults from '../../pages/BusSearchResults';
import { clearBusResults, setSearchCities } from '../../slices/busTicketSlice';

const { navigateMock, dispatchMock, searchMock, state } = vi.hoisted(() => ({
    navigateMock: vi.fn(),
    dispatchMock: vi.fn(),
    searchMock: vi.fn(),
    state: { current: {} as any, buses: [] as any[], isLoading: false },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state.current),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<any>('react-router-dom')),
    useNavigate: () => navigateMock,
}));

vi.mock('../../hooks/useSearchBusApi', () => ({
    default: () => ({ buses: state.buses, isLoading: state.isLoading, search: searchMock }),
}));

vi.mock('../../components/busList/BusCard', () => ({
    default: ({ bus }: any) => <div data-testid="bus-card">{bus.operator}</div>,
}));

vi.mock('../../components/busList/SearchBar', () => ({
    default: (p: any) => (
        <div data-testid="search-bar">
            <span data-testid="search-values">{[p.from, p.to, p.date, p.fromId, p.toId].join('|')}</span>
            <button
                type="button"
                onClick={() => p.onSearch({ from: p.from, to: p.to, fromId: p.fromId, toId: p.toId, date: p.date })}
            >
                search-same
            </button>
            <button
                type="button"
                onClick={() => p.onSearch({ from: 'Delhi', to: 'Jaipur', fromId: '9', toId: '10', date: '12 Dec 2026' })}
            >
                search-new
            </button>
        </div>
    ),
}));

vi.mock('../../components/busList/FilterSidebar', () => ({
    default: (p: any) => (
        <div data-testid="filter-sidebar">
            <span data-testid="type-filters">{p.busTypeFilters.join(';')}</span>
            {p.busTypeFilters.map((f: string) => (
                <button key={f} type="button" onClick={() => p.onToggleFilter(f)}>filter:{f}</button>
            ))}
            <span data-testid="price-range">{p.priceRange.join('-')}</span>
            <span data-testid="price-bounds">{p.minPrice}-{p.maxPrice}</span>
            <span data-testid="best-details">{[p.bestOptionDetails.cheapest, p.bestOptionDetails.earliest, p.bestOptionDetails.fastest].join(' || ')}</span>
            <span data-testid="departure-counts">{Object.entries(p.departureCounts).map(([k, v]) => `${k}:${v}`).join(',')}</span>
            <span data-testid="amenities">{p.availableAmenities.join(',')}</span>
            <span data-testid="best-option">{String(p.bestOption)}</span>
            {['Morning', 'Noon', 'Afternoon', 'Night'].map(d => (
                <button key={d} type="button" onClick={() => p.onToggleDeparture(d)}>dep:{d}</button>
            ))}
            {p.availableAmenities.map((a: string) => (
                <button key={a} type="button" onClick={() => p.onToggleAmenity(a)}>amenity:{a}</button>
            ))}
            {['cheapest', 'earliest', 'fastest'].map(o => (
                <button key={o} type="button" onClick={() => p.onBestOption(o)}>best:{o}</button>
            ))}
            <button type="button" onClick={() => p.onPriceChange([600, 1000])}>price:600-1000</button>
            <button type="button" onClick={() => p.onPriceChange([5000, 6000])}>price:none</button>
            <button type="button" onClick={p.onReset}>reset</button>
        </div>
    ),
}));

vi.mock('../../components/busList/BusListHeader', () => ({
    default: (p: any) => (
        <div data-testid="list-header">
            <span data-testid="sort-state">{`${p.activeSort}:${p.sortDir}`}</span>
            {['departure', 'duration', 'arrival', 'price'].map(k => (
                <button key={k} type="button" onClick={() => p.onSortToggle(k)}>sort:{k}</button>
            ))}
        </div>
    ),
}));

const makeBus = (o: Partial<any>) => ({
    id: o.operator,
    operator: 'Op',
    type: 'Bus',
    rating: 0,
    ratings: 0,
    liveTracking: false,
    departCity: 'Bangalore',
    departTime: '00:00',
    departDate: '10 Dec 2026',
    arrivalCity: 'Chennai',
    arrivalTime: '00:00',
    arrivalDate: '10 Dec 2026',
    duration: '00:00 hrs',
    seats: 10,
    single: 2,
    price: 0,
    originalPrice: 0,
    isAC: false,
    isSleeper: false,
    isSeater: false,
    hasFreeCancellation: false,
    bpDpSeatLayout: false,
    amenities: [],
    ...o,
});

const BUSES = [
    makeBus({ operator: 'Alpha', price: 800, departTime: '06:00', arrivalTime: '12:00', duration: '06:00 hrs', isAC: true, isSleeper: true, liveTracking: true, hasFreeCancellation: true, rating: 4.5, amenities: ['WiFi', 'Water'] }),
    makeBus({ operator: 'Bravo', price: 500, departTime: '13:00', arrivalTime: '20:00', duration: '07:00 hrs', isSeater: true, rating: 3.5, amenities: ['Water'] }),
    makeBus({ operator: 'Charlie', price: 1200, departTime: '16:00', arrivalTime: '19:00', duration: '03:00 hrs', isAC: true, isSeater: true, rating: 4, amenities: ['Charging Point'] }),
    makeBus({ operator: 'Delta', price: 650, departTime: '22:30', arrivalTime: '06:00', arrivalDate: '11 Dec 2026', duration: '07:30 hrs', isSleeper: true, rating: 2, amenities: [] }),
];

const buildState = (overrides: Record<string, any> = {}) => ({
    reducer: {
        auth: { id: 1, role: 'corporate' },
        busTicket: {
            from: 'Bangalore',
            to: 'Chennai',
            sourceId: '1',
            destinationId: '2',
            doj: '10 Dec 2026',
            ...overrides,
        },
    },
});

const cardNames = () => screen.queryAllByTestId('bus-card').map(c => c.textContent);
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('BusSearchResults page', () => {
    beforeAll(() => {
        window.scrollTo = vi.fn() as any;
    });

    beforeEach(() => {
        navigateMock.mockReset();
        dispatchMock.mockReset();
        searchMock.mockReset();
        state.current = buildState();
        state.buses = BUSES;
        state.isLoading = false;
    });

    it('clears previous results on mount and searches with the stored route', () => {
        render(<BusSearchResults />);
        expect(dispatchMock).toHaveBeenCalledWith(clearBusResults());
        expect(searchMock).toHaveBeenCalledWith('1', '2', '10 Dec 2026', 'Bangalore', 'Chennai');
        expect(screen.getByTestId('search-values')).toHaveTextContent('Bangalore|Chennai|10 Dec 2026|1|2');
    });

    it('does not search when the route is incomplete', () => {
        state.current = buildState({ destinationId: '' });
        render(<BusSearchResults />);
        expect(searchMock).not.toHaveBeenCalled();
    });

    it('shows a loader instead of the results while searching', () => {
        state.isLoading = true;
        render(<BusSearchResults />);
        expect(screen.queryByTestId('filter-sidebar')).not.toBeInTheDocument();
        expect(screen.queryByTestId('list-header')).not.toBeInTheDocument();
        expect(document.querySelector('.ant-spin')).toBeInTheDocument();
    });

    it('shows the no-results message when the route has no buses', () => {
        state.buses = [];
        render(<BusSearchResults />);
        expect(screen.getByText('No buses found for this route')).toBeInTheDocument();
        expect(screen.getByTestId('type-filters').textContent).toBe('');
        expect(screen.getByTestId('price-bounds')).toHaveTextContent('0-10000');
    });

    it('renders all buses and derives filter metadata from them', () => {
        render(<BusSearchResults />);
        expect(cardNames()).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta']);
        expect(screen.getByTestId('type-filters').textContent).toBe(
            'AC (2);Non AC (2);Sleeper (2);Seater (2);Live tracking (1);Free cancellation (1);High rated (2)',
        );
        expect(screen.getByTestId('price-bounds')).toHaveTextContent('500-1200');
        expect(screen.getByTestId('price-range')).toHaveTextContent('500-1200');
        expect(screen.getByTestId('departure-counts')).toHaveTextContent('Morning:1,Noon:1,Afternoon:1,Night:1');
        expect(screen.getByTestId('amenities')).toHaveTextContent('Charging Point,Water,WiFi');
        expect(screen.getByTestId('best-details')).toHaveTextContent(
            '₹500.00 · 07:00 hrs || 06:00 · ₹800.00 || 03:00 hrs · ₹1,200.00',
        );
    });

    describe('filters', () => {
        it('filters by a single bus type', () => {
            render(<BusSearchResults />);
            click('filter:AC (2)');
            expect(cardNames()).toEqual(['Alpha', 'Charlie']);
        });

        it('combines bus type filters with AND semantics and toggles them off again', () => {
            render(<BusSearchResults />);
            click('filter:AC (2)');
            click('filter:Sleeper (2)');
            expect(cardNames()).toEqual(['Alpha']);
            click('filter:Sleeper (2)');
            expect(cardNames()).toEqual(['Alpha', 'Charlie']);
        });

        it('shows the no-match message when filters exclude every bus', () => {
            render(<BusSearchResults />);
            click('filter:Non AC (2)');
            click('filter:High rated (2)');
            expect(cardNames()).toEqual([]);
            expect(screen.getByText('No buses match the selected filters')).toBeInTheDocument();
        });

        it('filters by departure window and supports multiple windows', () => {
            render(<BusSearchResults />);
            click('dep:Morning');
            expect(cardNames()).toEqual(['Alpha']);
            click('dep:Night');
            expect(cardNames()).toEqual(['Alpha', 'Delta']);
            expect(screen.getByTestId('type-filters').textContent).toBe(
                'AC (1);Non AC (1);Sleeper (2);Live tracking (1);Free cancellation (1);High rated (1)',
            );
        });

        it('filters by amenity', () => {
            render(<BusSearchResults />);
            click('amenity:Water');
            expect(cardNames()).toEqual(['Alpha', 'Bravo']);
            click('amenity:WiFi');
            expect(cardNames()).toEqual(['Alpha']);
        });

        it('filters by price range and recomputes counts and best options', () => {
            render(<BusSearchResults />);
            click('price:600-1000');
            expect(cardNames()).toEqual(['Alpha', 'Delta']);
            expect(screen.getByTestId('departure-counts')).toHaveTextContent('Morning:1,Noon:0,Afternoon:0,Night:1');
            expect(screen.getByTestId('best-details')).toHaveTextContent(
                '₹650.00 · 07:30 hrs || 06:00 · ₹800.00 || 06:00 hrs · ₹800.00',
            );
        });

        it('clears best option details when nothing is in the price range', () => {
            render(<BusSearchResults />);
            click('price:none');
            expect(cardNames()).toEqual([]);
            expect(screen.getByTestId('best-details').textContent).toBe(' ||  || ');
            expect(screen.getByTestId('type-filters').textContent).toBe('');
        });

        it('resets every filter, best option and sort', () => {
            render(<BusSearchResults />);
            click('filter:AC (2)');
            click('dep:Morning');
            click('best:cheapest');
            click('sort:price');
            click('price:600-1000');
            expect(cardNames()).toEqual(['Alpha']);
            click('reset');
            expect(cardNames()).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta']);
            expect(screen.getByTestId('price-range')).toHaveTextContent('500-1200');
            expect(screen.getByTestId('best-option')).toHaveTextContent('null');
            expect(screen.getByTestId('sort-state')).toHaveTextContent('null:null');
        });
    });

    describe('best option ordering', () => {
        it('orders by cheapest', () => {
            render(<BusSearchResults />);
            click('best:cheapest');
            expect(cardNames()).toEqual(['Bravo', 'Delta', 'Alpha', 'Charlie']);
        });

        it('orders by earliest departure', () => {
            state.buses = [BUSES[3], BUSES[2], BUSES[1], BUSES[0]];
            render(<BusSearchResults />);
            click('best:earliest');
            expect(cardNames()).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta']);
        });

        it('orders by fastest', () => {
            render(<BusSearchResults />);
            click('best:fastest');
            expect(cardNames()).toEqual(['Charlie', 'Alpha', 'Bravo', 'Delta']);
        });

        it('takes precedence over the column sort', () => {
            render(<BusSearchResults />);
            click('sort:price');
            click('sort:price');
            click('best:fastest');
            expect(cardNames()).toEqual(['Charlie', 'Alpha', 'Bravo', 'Delta']);
        });
    });

    describe('column sorting', () => {
        it('cycles price sort asc -> desc -> off', () => {
            render(<BusSearchResults />);
            click('sort:price');
            expect(screen.getByTestId('sort-state')).toHaveTextContent('price:asc');
            expect(cardNames()).toEqual(['Bravo', 'Delta', 'Alpha', 'Charlie']);
            click('sort:price');
            expect(screen.getByTestId('sort-state')).toHaveTextContent('price:desc');
            expect(cardNames()).toEqual(['Charlie', 'Alpha', 'Delta', 'Bravo']);
            click('sort:price');
            expect(screen.getByTestId('sort-state')).toHaveTextContent('null:null');
            expect(cardNames()).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta']);
        });

        it('switching column restarts at ascending', () => {
            render(<BusSearchResults />);
            click('sort:price');
            click('sort:price');
            click('sort:duration');
            expect(screen.getByTestId('sort-state')).toHaveTextContent('duration:asc');
            expect(cardNames()).toEqual(['Charlie', 'Alpha', 'Bravo', 'Delta']);
        });

        it('sorts by departure time', () => {
            state.buses = [BUSES[3], BUSES[1], BUSES[0], BUSES[2]];
            render(<BusSearchResults />);
            click('sort:departure');
            expect(cardNames()).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta']);
        });

        it('sorts by arrival taking next-day arrivals into account', () => {
            // Delta departs 22:30 and arrives 06:00 the NEXT day, so it arrives last.
            render(<BusSearchResults />);
            click('sort:arrival');
            expect(cardNames()).toEqual(['Alpha', 'Charlie', 'Bravo', 'Delta']);
        });
    });

    describe('pagination', () => {
        const many = Array.from({ length: 12 }, (_, i) => makeBus({
            operator: `Bus${String(i + 1).padStart(2, '0')}`,
            price: 100 + i,
            departTime: '10:00',
            arrivalTime: '15:00',
            duration: '05:00 hrs',
            isAC: i % 2 === 0,
        }));

        it('shows 10 buses per page and moves to the next page', () => {
            state.buses = many;
            render(<BusSearchResults />);
            expect(cardNames()).toHaveLength(10);
            fireEvent.click(screen.getByTitle('2'));
            expect(cardNames()).toEqual(['Bus11', 'Bus12']);
        });

        it('returns to page 1 when a filter changes', () => {
            state.buses = many;
            render(<BusSearchResults />);
            fireEvent.click(screen.getByTitle('2'));
            click('filter:AC (6)');
            expect(cardNames()).toEqual(['Bus01', 'Bus03', 'Bus05', 'Bus07', 'Bus09', 'Bus11']);
            const pager = document.querySelector('.ant-pagination') as HTMLElement;
            expect(within(pager).getByTitle('1')).toHaveClass('ant-pagination-item-active');
        });
    });

    describe('search bar', () => {
        it('stores the new route and navigates to results on a changed search', () => {
            render(<BusSearchResults />);
            click('search-new');
            expect(dispatchMock).toHaveBeenCalledWith(setSearchCities({
                sourceId: '9', destinationId: '10', from: 'Delhi', to: 'Jaipur', doj: '12 Dec 2026',
            }));
            expect(navigateMock).toHaveBeenCalledWith(`${paths.dashboard.corporateTravel}/${paths.bus.index}/${paths.bus.results}`);
        });

        it('re-runs the search when submitted with unchanged values', () => {
            render(<BusSearchResults />);
            const before = searchMock.mock.calls.length;
            click('search-same');
            expect(searchMock.mock.calls.length).toBe(before + 1);
            expect(searchMock).toHaveBeenLastCalledWith('1', '2', '10 Dec 2026', 'Bangalore', 'Chennai');
            expect(navigateMock).toHaveBeenCalled();
        });
    });
});
