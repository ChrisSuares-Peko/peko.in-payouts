import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import {
    blockTicket,
    bookTicket,
    cancelBooking,
    downloadTicket,
    getBookingDetails,
    getBookings,
    getBpDpDetails,
    getBusCities,
    getTripDetails,
    searchBuses,
} from '../../api';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const get = ApiClient.get as Mock;
const post = ApiClient.post as Mock;
const user = { userId: 7, userType: 'corporate' } as any;

beforeEach(() => {
    vi.clearAllMocks();
});

describe('getBusCities', () => {
    it('returns the cities from the response', async () => {
        get.mockResolvedValue({ data: { cities: [{ id: 1, name: 'Bengaluru', state: 'KA' }] } });

        await expect(getBusCities(user)).resolves.toEqual([{ id: 1, name: 'Bengaluru', state: 'KA' }]);
        expect(get).toHaveBeenCalledWith('corporate/7/travel/bus/cities');
    });

    it('returns null when the request fails', async () => {
        get.mockRejectedValue(new Error('network'));

        await expect(getBusCities(user)).resolves.toBeNull();
    });
});

describe('searchBuses', () => {
    const query = { ...user, source: '3', destination: '7', doj: '2026-12-10' };

    it('passes the route and date as query params and returns the trips', async () => {
        get.mockResolvedValue({ data: { availableTrips: [{ id: 'a' }, { id: 'b' }] } });

        await expect(searchBuses(query)).resolves.toEqual([{ id: 'a' }, { id: 'b' }]);
        expect(get).toHaveBeenCalledWith('corporate/7/travel/bus/search', {
            params: { source: '3', destination: '7', doj: '2026-12-10' },
        });
    });

    it('wraps a single trip object in an array', async () => {
        get.mockResolvedValue({ data: { availableTrips: { id: 'only' } } });

        await expect(searchBuses(query)).resolves.toEqual([{ id: 'only' }]);
    });

    it('returns an empty list when there are no trips or the call fails', async () => {
        get.mockResolvedValueOnce({ data: {} });
        await expect(searchBuses(query)).resolves.toEqual([]);

        get.mockRejectedValueOnce(new Error('network'));
        await expect(searchBuses(query)).resolves.toEqual([]);
    });
});

describe('getBpDpDetails / getTripDetails', () => {
    it('fetches boarding/dropping details for a trip', async () => {
        get.mockResolvedValue({ data: { bpDetails: [] } });

        await expect(getBpDpDetails({ ...user, id: 'trip-1' })).resolves.toEqual({ bpDetails: [] });
        expect(get).toHaveBeenCalledWith('corporate/7/travel/bus/bpdp-details', { params: { id: 'trip-1' } });
    });

    it('sends bpId/dpId to trip details only when provided', async () => {
        get.mockResolvedValue({ data: { seats: [] } });

        await getTripDetails({ ...user, id: 'trip-1' });
        expect(get).toHaveBeenLastCalledWith('corporate/7/travel/bus/trip-details', { params: { id: 'trip-1' } });

        await getTripDetails({ ...user, id: 'trip-1', bpId: '10', dpId: '20' });
        expect(get).toHaveBeenLastCalledWith('corporate/7/travel/bus/trip-details', {
            params: { id: 'trip-1', bpId: '10', dpId: '20' },
        });
    });

    it('return null on failure', async () => {
        get.mockRejectedValue(new Error('network'));

        await expect(getBpDpDetails({ ...user, id: 'x' })).resolves.toBeNull();
        await expect(getTripDetails({ ...user, id: 'x' })).resolves.toBeNull();
    });
});

describe('blockTicket', () => {
    const payload = { availableTripId: 'trip-1', inventoryItems: [] } as any;

    it('posts the payload and returns the response data', async () => {
        post.mockResolvedValue({ data: { blockKey: 'BLK', blockTime: 480 } });

        await expect(blockTicket({ ...user, payload })).resolves.toEqual({ blockKey: 'BLK', blockTime: 480 });
        expect(post).toHaveBeenCalledWith('corporate/7/travel/bus/block', payload);
    });

    it('rethrows with the server message and response code', async () => {
        post.mockRejectedValue({ response: { data: { message: 'Seat already booked', responseCode: 'E101' } } });

        await expect(blockTicket({ ...user, payload })).rejects.toMatchObject({
            message: 'Seat already booked',
            responseCode: 'E101',
        });
    });

    it('falls back to the error field, then a generic message', async () => {
        post.mockRejectedValueOnce({ response: { data: { error: 'Trip closed' } } });
        await expect(blockTicket({ ...user, payload })).rejects.toThrow('Trip closed');

        post.mockRejectedValueOnce(new Error('network'));
        await expect(blockTicket({ ...user, payload })).rejects.toThrow(
            'Failed to block ticket. Please try again.'
        );
    });
});

describe('bookTicket', () => {
    it('posts the block key, contact and coupon details', async () => {
        post.mockResolvedValue({ data: { tin: 'TIN1' } });

        const result = await bookTicket({
            ...user,
            blockKey: 'BLK',
            contactPhone: '9876543210',
            contactEmail: 'a@b.com',
            couponCode: 'SAVE10',
            couponAmount: 50,
            pgAmount: 950,
        });

        expect(result).toEqual({ tin: 'TIN1' });
        expect(post).toHaveBeenCalledWith('corporate/7/travel/bus/book', {
            blockKey: 'BLK',
            contactPhone: '9876543210',
            contactEmail: 'a@b.com',
            couponCode: 'SAVE10',
            couponAmount: 50,
            pgAmount: 950,
        });
    });

    it('returns null on failure', async () => {
        post.mockRejectedValue(new Error('network'));

        await expect(
            bookTicket({ ...user, blockKey: 'BLK', contactPhone: '', contactEmail: '' })
        ).resolves.toBeNull();
    });
});

describe('cancelBooking', () => {
    const args = { ...user, tin: 'TIN1', seatsToCancel: ['A1'], corporateTxnId: 'TXN1' };

    it('includes the email only when given', async () => {
        post.mockResolvedValue({ status: 'success' });

        await cancelBooking(args);
        expect(post).toHaveBeenLastCalledWith('corporate/7/travel/bus/cancel', {
            tin: 'TIN1',
            seatsToCancel: ['A1'],
            corporateTxnId: 'TXN1',
        });

        await cancelBooking({ ...args, email: 'a@b.com' });
        expect(post).toHaveBeenLastCalledWith('corporate/7/travel/bus/cancel', {
            tin: 'TIN1',
            seatsToCancel: ['A1'],
            corporateTxnId: 'TXN1',
            email: 'a@b.com',
        });
    });

    it('returns the response itself (not .data), or null on failure', async () => {
        post.mockResolvedValueOnce({ status: 'success', refundAmount: '450' });
        await expect(cancelBooking(args)).resolves.toEqual({ status: 'success', refundAmount: '450' });

        post.mockRejectedValueOnce(new Error('network'));
        await expect(cancelBooking(args)).resolves.toBeNull();
    });
});

describe('booking details, ticket download and bookings list', () => {
    it('fetches booking details by corporateTxnId', async () => {
        get.mockResolvedValue({ data: { tin: 'TIN1' } });

        await expect(getBookingDetails({ ...user, corporateTxnId: 'TXN1' })).resolves.toEqual({ tin: 'TIN1' });
        expect(get).toHaveBeenCalledWith('corporate/7/travel/bus/booking-details', {
            params: { corporateTxnId: 'TXN1' },
        });
    });

    it('fetches the ticket PDF by corporateTxnId', async () => {
        get.mockResolvedValue({ data: { pdfBase64: 'abc', pdfName: 'ticket' } });

        await expect(downloadTicket({ ...user, corporateTxnId: 'TXN1' })).resolves.toEqual({
            pdfBase64: 'abc',
            pdfName: 'ticket',
        });
        expect(get).toHaveBeenCalledWith('corporate/7/travel/bus/download-ticket', {
            params: { corporateTxnId: 'TXN1' },
        });
    });

    it('lists bookings with default paging and an optional type', async () => {
        get.mockResolvedValue({ data: { bookings: [] } });

        await getBookings(user);
        expect(get).toHaveBeenLastCalledWith('corporate/7/travel/bus/bookings', { params: { page: 1, limit: 10 } });

        await getBookings({ ...user, page: 2, limit: 5, type: 'upcoming' });
        expect(get).toHaveBeenLastCalledWith('corporate/7/travel/bus/bookings', {
            params: { page: 2, limit: 5, type: 'upcoming' },
        });
    });

    it('return null on failure', async () => {
        get.mockRejectedValue(new Error('network'));

        await expect(getBookingDetails({ ...user, corporateTxnId: 'x' })).resolves.toBeNull();
        await expect(downloadTicket({ ...user, corporateTxnId: 'x' })).resolves.toBeNull();
        await expect(getBookings(user)).resolves.toBeNull();
    });
});
