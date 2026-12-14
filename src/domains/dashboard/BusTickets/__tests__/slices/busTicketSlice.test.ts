import { afterEach, describe, expect, it, vi } from 'vitest';

import reducer, {
    clearBusResults,
    clearBusSearchResponse,
    setBlockData,
    setBlockKey,
    setBusSearchResponse,
    setContactDetails,
    setPassengers,
    setSearchCities,
    setSelectedSeatData,
    setSelectedSeats,
    setSelectedTripInfo,
    setTravellerForms,
} from '../../slices/busTicketSlice';

const initialState = reducer(undefined, { type: '@@INIT' });

const searchData = { agentMappedToCp: '', agentMappedToEarning: '', availableTrips: [{ id: 'trip-1' } as any] };
const tripInfo = { busId: 'trip-1', boardingPointId: '10', droppingPointId: '20' } as any;
const passenger = { name: 'Asha', age: 30, gender: 'F', seat: 'A1' } as any;
const travellerForm = {
    firstName: 'Asha',
    lastName: 'Rao',
    dob: '1995-01-01',
    gender: 'Female',
    countryCode: '+91',
    phone: '9876543210',
    email: 'asha@example.com',
    idType: 'Aadhaar',
    idNumber: '234567890123',
    address: 'Bengaluru',
};

describe('busTicketSlice', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('starts empty with an 8-minute block window', () => {
        expect(initialState).toEqual({
            searchData: null,
            selectedSeats: [],
            selectedSeatData: [],
            selectedTripInfo: null,
            passengers: [],
            travellerForms: [],
            sourceId: '',
            destinationId: '',
            from: '',
            to: '',
            doj: '',
            blockKey: '',
            blockTime: 480,
            blockInitiatedAt: null,
            contactPhone: '',
            contactEmail: '',
        });
    });

    it('stores the search response, seats, trip info, passengers and traveller forms', () => {
        let state = reducer(initialState, setBusSearchResponse(searchData));
        state = reducer(state, setSelectedSeats(['A1', 'A2']));
        state = reducer(state, setSelectedSeatData([{ seatName: 'A1' } as any]));
        state = reducer(state, setSelectedTripInfo(tripInfo));
        state = reducer(state, setPassengers([passenger]));
        state = reducer(state, setTravellerForms([travellerForm]));

        expect(state.searchData).toEqual(searchData);
        expect(state.selectedSeats).toEqual(['A1', 'A2']);
        expect(state.selectedSeatData).toEqual([{ seatName: 'A1' }]);
        expect(state.selectedTripInfo).toEqual(tripInfo);
        expect(state.passengers).toEqual([passenger]);
        expect(state.travellerForms).toEqual([travellerForm]);
    });

    it('stores the searched cities and journey date', () => {
        const state = reducer(
            initialState,
            setSearchCities({ sourceId: '3', destinationId: '7', from: 'Bengaluru', to: 'Chennai', doj: '2026-12-10' })
        );

        expect(state).toMatchObject({
            sourceId: '3',
            destinationId: '7',
            from: 'Bengaluru',
            to: 'Chennai',
            doj: '2026-12-10',
        });
    });

    it('stores contact details', () => {
        const state = reducer(
            initialState,
            setContactDetails({ contactPhone: '9876543210', contactEmail: 'a@b.com' })
        );

        expect(state.contactPhone).toBe('9876543210');
        expect(state.contactEmail).toBe('a@b.com');
    });

    it('setBlockKey only changes the block key', () => {
        const state = reducer(initialState, setBlockKey('BLK-1'));

        expect(state.blockKey).toBe('BLK-1');
        expect(state.blockInitiatedAt).toBeNull();
        expect(state.blockTime).toBe(480);
    });

    it('setBlockData stores the key and time and stamps when the block started', () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-12-07T10:00:00.000Z'));

        const state = reducer(initialState, setBlockData({ blockKey: 'BLK-2', blockTime: 600 }));

        expect(state.blockKey).toBe('BLK-2');
        expect(state.blockTime).toBe(600);
        expect(state.blockInitiatedAt).toBe('2026-12-07T10:00:00.000Z');
    });

    it('setBlockData falls back to 8 minutes when no block time is given', () => {
        const state = reducer(initialState, setBlockData({ blockKey: 'BLK-3', blockTime: 0 }));

        expect(state.blockTime).toBe(480);
    });

    it('clearBusResults resets the booking but keeps the searched route', () => {
        let state = reducer(
            initialState,
            setSearchCities({ sourceId: '3', destinationId: '7', from: 'Bengaluru', to: 'Chennai', doj: '2026-12-10' })
        );
        state = reducer(state, setBusSearchResponse(searchData));
        state = reducer(state, setSelectedSeats(['A1']));
        state = reducer(state, setSelectedTripInfo(tripInfo));
        state = reducer(state, setPassengers([passenger]));
        state = reducer(state, setTravellerForms([travellerForm]));
        state = reducer(state, setBlockData({ blockKey: 'BLK', blockTime: 600 }));
        state = reducer(state, setContactDetails({ contactPhone: '9876543210', contactEmail: 'a@b.com' }));

        state = reducer(state, clearBusResults());

        expect(state).toEqual({
            ...initialState,
            sourceId: '3',
            destinationId: '7',
            from: 'Bengaluru',
            to: 'Chennai',
            doj: '2026-12-10',
        });
    });

    it('clearBusSearchResponse resets everything, including the route', () => {
        let state = reducer(
            initialState,
            setSearchCities({ sourceId: '3', destinationId: '7', from: 'Bengaluru', to: 'Chennai', doj: '2026-12-10' })
        );
        state = reducer(state, setBlockData({ blockKey: 'BLK', blockTime: 600 }));

        expect(reducer(state, clearBusSearchResponse())).toEqual(initialState);
    });
});
