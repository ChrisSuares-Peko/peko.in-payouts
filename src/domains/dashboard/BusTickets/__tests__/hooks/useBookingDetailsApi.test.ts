import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { getBookingDetails } from '../../api';
import useBookingDetailsApi from '../../hooks/useBookingDetailsApi';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: any) => unknown) =>
        selector({ reducer: { auth: { id: 7, role: 'corporate' } } }),
}));

vi.mock('../../api', () => ({ getBookingDetails: vi.fn() }));

const raw = {
    tin: 'TIN123',
    pnr: 'PNR-IGNORED',
    travels: 'SRS Travels',
    busType: 'A/C Sleeper',
    transactionDate: '2026-12-01T09:05:00',
    amountInINR: '1840.00',
    surcharge: '25',
    couponCode: 'SAVE10',
    couponDiscount: 100,
    pgAmount: 1740,
    contactEmail: 'a@b.com',
    cancellationPolicy: 'policy-text',
    tripDetails: {
        doj: '2026-12-10',
        pickUpTime: '1320', // 22:00
        dropTime: '1830', // 30:30 → 06:30 next day
        pickUpLocation: 'Majestic',
        pickUpLandmark: 'KR Market',
        dropLocation: 'Koyambedu',
        dropLandmark: 'CMBT',
        sourceCity: 'Bengaluru',
        destinationCity: 'Chennai',
    },
    passengers: [
        { seatName: 'A1', passenger: { name: 'Asha Rao', age: '30', gender: 'FEMALE' } },
        { seatName: 'A2', passenger: { name: 'Ravi Rao', age: '34', gender: 'male' } },
    ],
    fare: {
        inventoryItems: [
            { baseFare: '800', grandTotalFare: '920.00', serviceTax: '40.00', serviceTaxPercentage: '5' },
            { baseFare: '800', grandTotalFare: '920.00', serviceTax: '40.00' },
        ],
    },
};

const load = async (data: Record<string, any> | null) => {
    (getBookingDetails as Mock).mockResolvedValue(data);
    const hook = renderHook(() => useBookingDetailsApi('TXN-1'));
    // isLoading starts false, so wait for the request itself, then let it settle.
    await waitFor(() => expect(getBookingDetails).toHaveBeenCalled());
    await act(async () => {});
    expect(hook.result.current.isLoading).toBe(false);
    return hook.result;
};

beforeEach(() => {
    vi.clearAllMocks();
});

describe('useBookingDetailsApi', () => {
    it('does not fetch without a transaction id', () => {
        const { result } = renderHook(() => useBookingDetailsApi(''));

        expect(getBookingDetails).not.toHaveBeenCalled();
        expect(result.current.detail).toBeNull();
    });

    it('fetches the booking by corporateTxnId', async () => {
        await load(raw);

        expect(getBookingDetails).toHaveBeenCalledWith({ userId: 7, userType: 'corporate', corporateTxnId: 'TXN-1' });
    });

    it('maps trip, timing and route details, rolling the arrival date over past midnight', async () => {
        const result = await load(raw);

        expect(result.current.detail).toMatchObject({
            tin: 'TIN123',
            corporateTxnId: 'TXN-1',
            operator: 'SRS Travels',
            busType: 'A/C Sleeper',
            departureTime: '22:00',
            departureDate: 'Thu, 10 Dec',
            departureLocation: 'Majestic',
            departureLandmark: 'KR Market',
            arrivalTime: '06:30',
            arrivalDate: 'Fri, 11 Dec',
            arrivalLocation: 'Koyambedu',
            arrivalLandmark: 'CMBT',
            duration: '8h 30m',
            routeFrom: 'Bengaluru',
            routeTo: 'Chennai',
            bookingDate: 'Tue, 01 Dec 2026, 09:05',
            amount: '1840.00',
        });
    });

    it('maps passengers with a capitalised gender', async () => {
        const result = await load(raw);

        expect(result.current.detail?.passengers).toEqual([
            { name: 'Asha Rao', age: '30', gender: 'Female', seat: 'A1' },
            { name: 'Ravi Rao', age: '34', gender: 'Male', seat: 'A2' },
        ]);
    });

    it('sums fares and taxes across seats and keeps coupon / payment details', async () => {
        const result = await load(raw);

        expect(result.current.detail).toMatchObject({
            baseFare: '800',
            fare: '920.00',
            totalFare: '1840.00',
            serviceTax: '80.00',
            serviceTaxPercentage: '5',
            bookingFee: '25',
            couponCode: 'SAVE10',
            couponDiscount: '100',
            pgAmount: '1740',
            cancellationPolicy: 'policy-text',
            contactEmail: 'a@b.com',
        });
    });

    it('keeps the arrival on the same day when the drop is before midnight', async () => {
        const result = await load({
            ...raw,
            tripDetails: { ...raw.tripDetails, pickUpTime: '360', dropTime: '840' }, // 06:00 → 14:00
        });

        expect(result.current.detail).toMatchObject({
            departureTime: '06:00',
            arrivalTime: '14:00',
            arrivalDate: 'Thu, 10 Dec',
            duration: '8h',
        });
    });

    it('falls back to alternate field names and safe defaults', async () => {
        const result = await load({
            pnr: 'PNR9',
            coupon_code: 'OLD',
            coupon_amount: 30,
            contact_email: 'c@d.com',
            fare: { bookingFee: '15', inventoryItems: [{ fare: '500', gst: '12', serviceTax: 'x' }] },
            tripDetails: { boardingLandmark: 'Gate 2', droppingLandmark: 'Stand 4', cancellationPolicy: 'trip-policy' },
        });

        expect(result.current.detail).toMatchObject({
            tin: 'PNR9',
            operator: '',
            departureTime: '',
            departureDate: '',
            arrivalDate: '',
            departureLandmark: 'Gate 2',
            arrivalLandmark: 'Stand 4',
            duration: '',
            bookingDate: '',
            passengers: [],
            fare: '500',
            totalFare: '500.00',
            serviceTax: '0.00',
            serviceTaxPercentage: '12',
            bookingFee: '15',
            couponCode: 'OLD',
            couponDiscount: '30',
            pgAmount: '',
            cancellationPolicy: 'trip-policy',
            contactEmail: 'c@d.com',
        });
    });

    it('leaves the detail empty when the booking cannot be loaded', async () => {
        const result = await load(null);

        expect(result.current.detail).toBeNull();
    });
});
