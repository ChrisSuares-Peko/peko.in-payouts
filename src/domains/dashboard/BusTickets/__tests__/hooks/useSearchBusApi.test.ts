import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { searchBuses } from '../../api';
import useSearchBusApi from '../../hooks/useSearchBusApi';
import { setBusSearchResponse } from '../../slices/busTicketSlice';

const dispatchMock = vi.hoisted(() => vi.fn());

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: any) => unknown) =>
        selector({ reducer: { auth: { id: 7, role: 'corporate' } } }),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../api', () => ({ searchBuses: vi.fn() }));

const rawTrip = {
    id: 'trip-1',
    travels: '  SRS Travels ',
    busType: 'A/C Sleeper (2+1)',
    rating: '4.3',
    total_rating_count: '1250',
    liveTrackingAvailable: 'true',
    doj: '2026-12-10T00:00:00+05:30',
    departureTime: '1320', // 22:00
    arrivalTime: '1800', // 06:00 next day
    nextDay: 'true',
    duration: '08:00',
    availableSeats: '23',
    availableSingleSeat: '4',
    fares: ['899.00', '749.50', 'abc'],
    AC: 'true',
    sleeper: 'true',
    seater: 'false',
    zeroCancellationTime: '120',
    bpDpSeatLayout: 'true',
    amenities: 'WiFi, Charging Point ,,Blankets',
    cancellationPolicy: '[{"cutoffTime":"0-12"}]',
    imagesMetadataUrl: 'https://img/meta',
    busImageCount: '5',
};

const search = async (trips: any[], date = '10 December 2026') => {
    (searchBuses as Mock).mockResolvedValue(trips);
    const { result } = renderHook(() => useSearchBusApi());
    await act(async () => {
        await result.current.search('3', '7', date, 'Bengaluru', 'Chennai');
    });
    return result;
};

beforeEach(() => {
    vi.clearAllMocks();
});

describe('useSearchBusApi', () => {
    it('starts idle with no buses', () => {
        const { result } = renderHook(() => useSearchBusApi());

        expect(result.current.isLoading).toBe(false);
        expect(result.current.buses).toEqual([]);
    });

    it('searches with the user, route and the date converted to YYYY-MM-DD', async () => {
        await search([]);

        expect(searchBuses).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            source: '3',
            destination: '7',
            doj: '2026-12-10',
        });
    });

    it.each([
        ['5 December 2026', '2026-12-05'],
        ['05 Dec 2026', '2026-12-05'],
        ['2026-12-05', '2026-12-05'],
        ['someday', 'someday'],
    ])('parses the date %j as %j', async (date, doj) => {
        await search([], date);

        expect((searchBuses as Mock).mock.calls[0][0].doj).toBe(doj);
    });

    it('stores the raw trips in Redux', async () => {
        await search([rawTrip]);

        expect(dispatchMock).toHaveBeenCalledWith(
            setBusSearchResponse({ agentMappedToCp: '', agentMappedToEarning: '', availableTrips: [rawTrip] as any })
        );
    });

    it('maps a raw trip into a bus card', async () => {
        const result = await search([rawTrip]);

        expect(result.current.isLoading).toBe(false);
        expect(result.current.buses).toEqual([
            {
                id: 'trip-1',
                operator: 'SRS Travels',
                type: 'A/C Sleeper (2+1)',
                rating: 4.3,
                ratings: 1250,
                liveTracking: true,
                departCity: 'Bengaluru',
                departTime: '22:00',
                departDate: '10 Dec 2026',
                arrivalCity: 'Chennai',
                arrivalTime: '06:00',
                arrivalDate: '11 Dec 2026',
                duration: '08:00',
                seats: 23,
                single: 4,
                price: 749.5,
                originalPrice: 749.5,
                isAC: true,
                isSleeper: true,
                isSeater: false,
                hasFreeCancellation: true,
                bpDpSeatLayout: true,
                amenities: ['WiFi', 'Charging Point', 'Blankets'],
                cancellationPolicy: '[{"cutoffTime":"0-12"}]',
                imagesMetadataUrl: 'https://img/meta',
                busImageCount: '5',
            },
        ]);
    });

    it('fills safe defaults for a sparse trip', async () => {
        const result = await search([{ fares: '650', doj: '2026-12-10', nextDay: 'false' }]);

        expect(result.current.buses[0]).toMatchObject({
            id: '0',
            operator: '',
            rating: 0,
            ratings: 0,
            liveTracking: false,
            price: 650,
            departTime: '',
            departDate: '10 Dec 2026',
            arrivalDate: '10 Dec 2026',
            hasFreeCancellation: false,
            amenities: [],
            cancellationPolicy: undefined,
        });
    });

    it('uses a price of 0 when no fare can be parsed', async () => {
        const result = await search([{ fares: ['n/a'], doj: '2026-12-10' }]);

        expect(result.current.buses[0].price).toBe(0);
    });

    it('shows the loading flag while the search is in flight', async () => {
        let resolve!: (v: any[]) => void;
        (searchBuses as Mock).mockReturnValue(new Promise(r => { resolve = r; }));
        const { result } = renderHook(() => useSearchBusApi());

        let pending!: Promise<void>;
        act(() => {
            pending = result.current.search('3', '7', '2026-12-10', 'A', 'B');
        });
        expect(result.current.isLoading).toBe(true);

        await act(async () => {
            resolve([]);
            await pending;
        });
        expect(result.current.isLoading).toBe(false);
    });
});
