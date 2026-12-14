import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import BusSeatSelection from '../../pages/BusSeatSelection';
import { setSelectedSeatData, setSelectedSeats, setSelectedTripInfo } from '../../slices/busTicketSlice';

const { navigateMock, dispatchMock, tripHookMock, mapDecksMock, state } = vi.hoisted(() => ({
    navigateMock: vi.fn(),
    dispatchMock: vi.fn(),
    tripHookMock: vi.fn(),
    mapDecksMock: vi.fn(),
    state: { current: {} as any, params: new URLSearchParams() },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state.current),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<any>('react-router-dom')),
    useNavigate: () => navigateMock,
    useSearchParams: () => [state.params, vi.fn()],
}));

vi.mock('../../hooks/useTripDetailsApi', () => ({
    default: (id: string, opts: any) => tripHookMock(id, opts),
}));

vi.mock('../../utils/mapTripDetails', () => ({
    mapTripDetailsToDecks: (d: any) => mapDecksMock(d),
}));

vi.mock('../../components/reviewBooking/BusSummaryCard', () => ({
    default: (p: any) => (
        <div data-testid="bus-summary">
            {[p.operator, p.busType, p.departStop, p.arrivalStop, p.departTime, p.arrivalTime, p.departDate, p.arrivalDate, p.duration, p.rating, p.ratingCount].join('|')}
        </div>
    ),
}));

const SEATS: [string, number, string, boolean][] = [
    ['s1', 500, 'L1', false],
    ['s2', 600, 'L2', true],
    ['s3', 100, 'L3', false],
    ['s4', 100, 'L4', false],
    ['s5', 100, 'L5', false],
    ['s6', 100, 'L6', false],
    ['s7', 100, 'L7', false],
];

vi.mock('../../components/SeatMap', () => ({
    default: ({ selectedSeats, onSeatToggle, lowerDeck, upperDeck }: any) => (
        <div data-testid="seat-map">
            <span data-testid="seat-map-selected">{selectedSeats.join(',')}</span>
            <span data-testid="seat-map-decks">{String(lowerDeck)}/{String(upperDeck)}</span>
            {SEATS.map(([id, price, name, ladies]) => (
                <button key={id} type="button" onClick={() => onSeatToggle(id, price, name, ladies)}>toggle-{id}</button>
            ))}
        </div>
    ),
}));

vi.mock('../../components/seatSelection/BusTabs', () => ({
    default: (p: any) => (
        <div data-testid="bus-tabs">
            <span data-testid="tabs-active">{p.activeTab}</span>
            <span data-testid="tabs-boarding">{p.boardingPoints.map((b: any) => `${b.id}:${b.name}@${b.time}`).join(';')}</span>
            <span data-testid="tabs-drop">{p.dropPoints.map((b: any) => `${b.id}:${b.name}@${b.time}`).join(';')}</span>
            <span data-testid="tabs-selected">{p.selectedBoardingId}/{p.selectedDropId}</span>
            <span data-testid="tabs-amenities">{p.amenities.join(',')}</span>
            <span data-testid="tabs-policy">{p.cancellationPolicy}</span>
            <button type="button" onClick={() => p.onBoardingSelect('bp2')}>pick-bp2</button>
            <button type="button" onClick={() => p.onDropSelect('dp1')}>pick-dp1</button>
            <button type="button" onClick={() => p.onTabChange('policy')}>tab-policy</button>
        </div>
    ),
}));

vi.mock('../../components/BookingSummary', () => ({
    default: ({ totalAmount, selectedSeats, boardingPoint, dropPoint, onProceed }: any) => (
        <div data-testid="booking-summary">
            <span data-testid="summary-total">{totalAmount}</span>
            <span data-testid="summary-seats">{selectedSeats.join(',')}</span>
            <span data-testid="summary-points">{boardingPoint?.name ?? '-'}/{dropPoint?.name ?? '-'}</span>
            <button type="button" onClick={onProceed}>proceed</button>
        </div>
    ),
}));

const rawTrip = {
    id: 'B1',
    boardingTimes: [
        { bpId: 'bp1', bpName: 'Majestic', time: '1290', address: 'addr1', landmark: 'lm1' },
        { bpId: 'bp2', bpName: 'Silk Board', time: '1320', address: 'addr2', landmark: 'lm2' },
    ],
    droppingTimes: { bpId: 'dp1', bpName: 'Koyambedu', time: '1740', address: 'addr3', landmark: 'lm3' },
    amenities: 'WiFi, Water ,',
    rating: '4.3',
    total_rating_count: '55',
    nextDay: 'true',
    cancellationPolicy: '0:12:100',
    maxSeatsPerTicket: '6',
};

const defaultParams = {
    busId: 'B1',
    operator: 'Orange Travels',
    type: 'AC Sleeper',
    from: 'Bangalore',
    to: 'Chennai',
    departTime: '21:30',
    arrivalTime: '05:00',
    duration: '7h 30m',
    date: '10 Dec 2026',
};

const buildState = (overrides: Record<string, any> = {}) => ({
    reducer: {
        auth: { id: 1, role: 'corporate' },
        busTicket: {
            selectedSeats: [],
            selectedSeatData: [],
            selectedTripInfo: null,
            searchData: { agentMappedToCp: '', agentMappedToEarning: '', availableTrips: [rawTrip] },
            ...overrides,
        },
    },
});

const travellerUrl = `${paths.dashboard.corporateTravel}/${paths.bus.index}/${paths.bus.results}/${paths.bus.seatSelection}/${paths.bus.traveller}`;

describe('BusSeatSelection page', () => {
    beforeEach(() => {
        navigateMock.mockReset();
        dispatchMock.mockReset();
        tripHookMock.mockReset();
        mapDecksMock.mockReset();
        tripHookMock.mockReturnValue({ tripDetails: { seats: [] }, isLoading: false });
        mapDecksMock.mockReturnValue({ lower: 'LOWER', upper: 'UPPER' });
        state.params = new URLSearchParams(defaultParams);
        state.current = buildState();
    });

    it('renders the bus summary from URL params and raw trip data', () => {
        render(<BusSeatSelection />);
        expect(screen.getByTestId('bus-summary')).toHaveTextContent(
            'Orange Travels|AC Sleeper|Bangalore|Chennai|21:30|05:00|10 Dec 2026|(next day)|7h 30m|4.3|55',
        );
    });

    it('requests trip details for the bus without bp/dp for non-RTC buses and maps decks for the seat map', () => {
        render(<BusSeatSelection />);
        expect(tripHookMock).toHaveBeenCalledWith('B1', { bpId: undefined, dpId: undefined, skip: false });
        expect(mapDecksMock).toHaveBeenCalledWith({ seats: [] });
        expect(screen.getByTestId('seat-map-decks')).toHaveTextContent('LOWER/UPPER');
    });

    it('shows a skeleton instead of the seat map while trip details load', () => {
        tripHookMock.mockReturnValue({ tripDetails: null, isLoading: true });
        render(<BusSeatSelection />);
        expect(screen.queryByTestId('seat-map')).not.toBeInTheDocument();
    });

    it('maps boarding/drop points (array and single object) with AM/PM times and auto-selects the first ones', () => {
        render(<BusSeatSelection />);
        expect(screen.getByTestId('tabs-boarding')).toHaveTextContent('bp1:Majestic@09:30 PM;bp2:Silk Board@10:00 PM');
        expect(screen.getByTestId('tabs-drop')).toHaveTextContent('dp1:Koyambedu@05:00 AM');
        expect(screen.getByTestId('tabs-selected')).toHaveTextContent('bp1/dp1');
        expect(screen.getByTestId('summary-points')).toHaveTextContent('Majestic/Koyambedu');
    });

    it('parses amenities and passes the cancellation policy to the tabs', () => {
        render(<BusSeatSelection />);
        expect(screen.getByTestId('tabs-amenities')).toHaveTextContent('WiFi,Water');
        expect(screen.getByTestId('tabs-amenities').textContent).toBe('WiFi,Water');
        expect(screen.getByTestId('tabs-policy')).toHaveTextContent('0:12:100');
    });

    it('updates the selected boarding point and active tab from BusTabs', () => {
        render(<BusSeatSelection />);
        expect(screen.getByTestId('tabs-active')).toHaveTextContent('boarding');
        fireEvent.click(screen.getByRole('button', { name: 'pick-bp2' }));
        expect(screen.getByTestId('summary-points')).toHaveTextContent('Silk Board/Koyambedu');
        fireEvent.click(screen.getByRole('button', { name: 'tab-policy' }));
        expect(screen.getByTestId('tabs-active')).toHaveTextContent('policy');
    });

    it('toggles seats on and off and keeps the total in sync', () => {
        render(<BusSeatSelection />);
        fireEvent.click(screen.getByRole('button', { name: 'toggle-s1' }));
        fireEvent.click(screen.getByRole('button', { name: 'toggle-s2' }));
        expect(screen.getByTestId('summary-seats')).toHaveTextContent('s1,s2');
        expect(screen.getByTestId('seat-map-selected')).toHaveTextContent('s1,s2');
        expect(screen.getByTestId('summary-total')).toHaveTextContent('1100');

        fireEvent.click(screen.getByRole('button', { name: 'toggle-s1' }));
        expect(screen.getByTestId('summary-seats').textContent).toBe('s2');
        expect(screen.getByTestId('summary-total')).toHaveTextContent('600');
    });

    it('clears previously stored seats on mount when opening a different trip', () => {
        state.current = buildState({
            selectedSeats: ['x1'],
            selectedSeatData: [{ seatName: 'X1', fare: 1, ladiesSeat: false }],
            selectedTripInfo: { busId: 'OTHER', boardingPointId: 'z', droppingPointId: 'z' },
        });
        render(<BusSeatSelection />);
        expect(dispatchMock).toHaveBeenCalledWith(setSelectedSeats([]));
        expect(dispatchMock).toHaveBeenCalledWith(setSelectedSeatData([]));
        expect(screen.getByTestId('summary-seats').textContent).toBe('');
    });

    it('restores stored seats and points when returning to the same trip', () => {
        state.current = buildState({
            selectedSeats: ['s3'],
            selectedSeatData: [{ seatName: 'L3', fare: 250, ladiesSeat: false }],
            selectedTripInfo: { busId: 'B1', boardingPointId: 'bp2', droppingPointId: 'dp1' },
        });
        render(<BusSeatSelection />);
        expect(dispatchMock).not.toHaveBeenCalled();
        expect(screen.getByTestId('summary-seats')).toHaveTextContent('s3');
        expect(screen.getByTestId('summary-total')).toHaveTextContent('250');
        expect(screen.getByTestId('tabs-selected')).toHaveTextContent('bp2/dp1');
    });

    it('falls back to the stored trip info when the URL has no params for the same trip', () => {
        state.params = new URLSearchParams();
        state.current = buildState({
            selectedTripInfo: {
                busId: 'B1', operator: 'Stored Op', busType: 'Seater', from: 'X', to: 'Y',
                departTime: '08:00', arrivalTime: '12:00', duration: '4h', departDate: '12 Dec 2026',
                boardingPointId: 'bp1', droppingPointId: 'dp1',
            },
        });
        render(<BusSeatSelection />);
        expect(tripHookMock).toHaveBeenCalledWith('B1', expect.anything());
        expect(screen.getByTestId('bus-summary')).toHaveTextContent('Stored Op|Seater|X|Y|08:00|12:00|12 Dec 2026');
    });

    describe('RTC (bpDpSeatLayout) buses', () => {
        it('asks for boarding/drop selection and skips trip details when no points are available', () => {
            state.params = new URLSearchParams({ ...defaultParams, bpDpSeatLayout: 'true' });
            state.current = buildState({
                searchData: { availableTrips: [{ ...rawTrip, boardingTimes: undefined, droppingTimes: undefined }] },
            });
            render(<BusSeatSelection />);
            expect(screen.getByText('Please select a boarding point and drop point to view available seats.')).toBeInTheDocument();
            expect(screen.queryByTestId('seat-map')).not.toBeInTheDocument();
            expect(tripHookMock).toHaveBeenCalledWith('B1', { bpId: '', dpId: '', skip: true });
        });

        it('fetches trip details with the selected bp/dp once both are chosen', () => {
            state.params = new URLSearchParams({ ...defaultParams, bpDpSeatLayout: 'true' });
            render(<BusSeatSelection />);
            expect(tripHookMock).toHaveBeenLastCalledWith('B1', { bpId: 'bp1', dpId: 'dp1', skip: false });
            expect(screen.getByTestId('seat-map')).toBeInTheDocument();
        });
    });

    it('stores the selection and trip info, then navigates to traveller details on proceed', () => {
        render(<BusSeatSelection />);
        fireEvent.click(screen.getByRole('button', { name: 'toggle-s1' }));
        fireEvent.click(screen.getByRole('button', { name: 'toggle-s2' }));
        fireEvent.click(screen.getByRole('button', { name: 'pick-bp2' }));
        fireEvent.click(screen.getByRole('button', { name: 'proceed' }));

        expect(dispatchMock).toHaveBeenCalledWith(setSelectedSeats(['s1', 's2']));
        expect(dispatchMock).toHaveBeenCalledWith(setSelectedSeatData([
            { seatName: 'L1', fare: 500, ladiesSeat: false },
            { seatName: 'L2', fare: 600, ladiesSeat: true },
        ]));
        expect(dispatchMock).toHaveBeenCalledWith(setSelectedTripInfo({
            operator: 'Orange Travels',
            busType: 'AC Sleeper',
            from: 'Bangalore',
            to: 'Chennai',
            departTime: '21:30',
            arrivalTime: '05:00',
            departDate: '10 Dec 2026',
            arrivalDate: '(next day)',
            duration: '7h 30m',
            departStop: 'Silk Board',
            arrivalStop: 'Koyambedu',
            busId: 'B1',
            boardingPointId: 'bp2',
            droppingPointId: 'dp1',
            cancellationPolicy: '0:12:100',
            rating: 4.3,
            ratingCount: 55,
        }));
        expect(navigateMock).toHaveBeenCalledWith(travellerUrl);
    });

    it('does not allow selecting more seats than the trip maxSeatsPerTicket', () => {
        // rawTrip.maxSeatsPerTicket is '6'; the page ignores it, so a 7th seat is accepted.
        render(<BusSeatSelection />);
        SEATS.forEach(([id]) => fireEvent.click(screen.getByRole('button', { name: `toggle-${id}` })));
        expect(screen.getByTestId('summary-seats').textContent?.split(',')).toHaveLength(6);
    });
});
