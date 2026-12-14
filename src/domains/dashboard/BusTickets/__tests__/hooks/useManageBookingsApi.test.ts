import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { getBookings } from '../../api';
import useManageBookingsApi from '../../hooks/useManageBookingsApi';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: any) => unknown) =>
        selector({ reducer: { auth: { id: 7, role: 'corporate' } } }),
}));

vi.mock('../../api', () => ({ getBookings: vi.fn() }));

const rawBooking = {
    id: 42,
    tin: 'TIN123',
    corporateTxnId: 'TXN-1',
    transactionDate: '2026-12-01T21:05:00',
    status: 'SUCCESS',
    orderStatus: 'BOOKED',
    amount: '1840.00',
    bookingDetails: {
        travels: 'SRS Travels',
        busType: 'A/C Sleeper',
        doj: '2026-12-10',
        pickupTime: '1320', // 10:00 PM
        dropTime: '1830', // 06:30 AM next day
        pickupLocation: 'Majestic',
        dropLocation: 'Koyambedu',
        sourceCity: 'Bengaluru',
        destinationCity: 'Chennai',
        inventoryItems: [{ seatName: 'A1' }, { seatName: 'A2' }, { seatName: '' }],
        cancellationPolicy: 'policy-text',
    },
};

const load = async (bookings: any[], type?: string) => {
    (getBookings as Mock).mockResolvedValue({ bookings });
    const hook = renderHook(() => useManageBookingsApi(type));
    // isLoading starts false, so wait for the request itself, then let it settle.
    await waitFor(() => expect(getBookings).toHaveBeenCalled());
    await act(async () => {});
    expect(hook.result.current.isLoading).toBe(false);
    return hook;
};

beforeEach(() => {
    vi.clearAllMocks();
});

describe('useManageBookingsApi', () => {
    it('fetches bookings for the user and the given type', async () => {
        await load([], 'upcoming');

        expect(getBookings).toHaveBeenCalledWith({ userId: 7, userType: 'corporate', type: 'upcoming' });
    });

    it('maps a raw booking into a booking card', async () => {
        const { result } = await load([rawBooking]);

        expect(result.current.bookings).toEqual([
            {
                id: '42',
                pnrNumber: 'TIN123',
                confirmationNumber: 'TXN-1',
                bookingDate: 'December 1 2026, at 09:05 PM',
                status: 'SUCCESS',
                orderStatus: 'BOOKED',
                amount: '1840.00',
                operator: 'SRS Travels',
                busType: 'A/C Sleeper',
                departureTime: '10:00 PM',
                departureDate: '10 Dec 2026',
                departureLocation: 'Majestic',
                arrivalTime: '06:30 AM',
                arrivalDate: '11 Dec 2026',
                arrivalLocation: 'Koyambedu',
                duration: '8h 30m',
                stops: 'Non stop',
                routeFrom: 'Bengaluru',
                routeTo: 'Chennai',
                ticketId: 'TIN123',
                seats: ['A1', 'A2'],
                cancellationPolicy: 'policy-text',
            },
        ]);
    });

    it('accepts a single inventory item object', async () => {
        const { result } = await load([
            { ...rawBooking, bookingDetails: { ...rawBooking.bookingDetails, inventoryItems: { seatName: 'B4' } } },
        ]);

        expect(result.current.bookings[0].seats).toEqual(['B4']);
    });

    it.each([
        ['0', '12:00 AM'],
        ['720', '12:00 PM'],
        ['795', '01:15 PM'],
    ])('formats %s minutes as %s', async (pickupTime, expected) => {
        const { result } = await load([
            { ...rawBooking, bookingDetails: { ...rawBooking.bookingDetails, pickupTime } },
        ]);

        expect(result.current.bookings[0].departureTime).toBe(expected);
    });

    it('fills safe defaults when booking details are missing', async () => {
        const { result } = await load([{ ...rawBooking, bookingDetails: undefined }]);

        expect(result.current.bookings[0]).toMatchObject({
            operator: '',
            departureTime: '',
            departureDate: '',
            arrivalDate: '',
            duration: '',
            seats: [],
            cancellationPolicy: '',
        });
    });

    it('keeps the previous list when the request fails', async () => {
        const { result } = await load([]);
        expect(result.current.bookings).toEqual([]);

        (getBookings as Mock).mockResolvedValue(null);
        act(() => result.current.refetch());

        await waitFor(() => expect(getBookings).toHaveBeenCalledTimes(2));
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.bookings).toEqual([]);
    });

    it('refetch loads the bookings again', async () => {
        const { result } = await load([]);

        (getBookings as Mock).mockResolvedValue({ bookings: [rawBooking] });
        act(() => result.current.refetch());

        await waitFor(() => expect(result.current.bookings).toHaveLength(1));
        expect(getBookings).toHaveBeenCalledTimes(2);
    });
});
