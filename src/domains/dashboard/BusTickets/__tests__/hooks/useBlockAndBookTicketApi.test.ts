import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { blockTicket, bookTicket } from '../../api';
import useBlockTicketApi from '../../hooks/useBlockTicketApi';
import useBookTicketApi from '../../hooks/useBookTicketApi';

const mockState = vi.hoisted(() => ({
    reducer: {
        auth: { id: 7, role: 'corporate' },
        busTicket: {
            selectedTripInfo: { busId: 'trip-1', boardingPointId: '101', droppingPointId: '202' } as any,
            sourceId: '3',
            destinationId: '9',
            blockKey: 'BLK-1',
            contactPhone: '9876543210',
            contactEmail: 'a@b.com',
        },
    },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: any) => unknown) => selector(mockState),
}));

vi.mock('../../api', () => ({ blockTicket: vi.fn(), bookTicket: vi.fn() }));

const inventoryItems = [{ seatName: 'A1', fare: '500', ladiesSeat: false, passenger: {} }] as any;

beforeEach(() => {
    vi.clearAllMocks();
    mockState.reducer.busTicket.selectedTripInfo = { busId: 'trip-1', boardingPointId: '101', droppingPointId: '202' };
    mockState.reducer.busTicket.blockKey = 'BLK-1';
});

describe('useBlockTicketApi', () => {
    it('blocks the seats for the selected trip and route', async () => {
        (blockTicket as Mock).mockResolvedValue({ blockKey: 'BLK-9' });
        const { result } = renderHook(() => useBlockTicketApi());

        let response: any;
        await act(async () => {
            response = await result.current.block(inventoryItems);
        });

        expect(blockTicket).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            payload: {
                availableTripId: 'trip-1',
                boardingPointId: 101,
                droppingPointId: 202,
                source: 3,
                destination: 9,
                inventoryItems,
            },
        });
        expect(response).toEqual({ data: { blockKey: 'BLK-9' } });
        expect(result.current.isLoading).toBe(false);
    });

    it('sends empty/zero ids when no trip is selected', async () => {
        mockState.reducer.busTicket.selectedTripInfo = null;
        (blockTicket as Mock).mockResolvedValue(null);
        const { result } = renderHook(() => useBlockTicketApi());

        await act(async () => {
            await result.current.block([]);
        });

        expect((blockTicket as Mock).mock.calls[0][0].payload).toMatchObject({
            availableTripId: '',
            boardingPointId: 0,
            droppingPointId: 0,
        });
    });

    it('returns the error message and response code instead of throwing', async () => {
        (blockTicket as Mock).mockRejectedValue(Object.assign(new Error('Seat already booked'), { responseCode: 'E101' }));
        const { result } = renderHook(() => useBlockTicketApi());

        let response: any;
        await act(async () => {
            response = await result.current.block(inventoryItems);
        });

        expect(response).toEqual({ data: null, error: 'Seat already booked', responseCode: 'E101' });
        expect(result.current.isLoading).toBe(false);
    });

    it('uses a generic message when the error has none', async () => {
        (blockTicket as Mock).mockRejectedValue({});
        const { result } = renderHook(() => useBlockTicketApi());

        let response: any;
        await act(async () => {
            response = await result.current.block(inventoryItems);
        });

        expect(response.error).toBe('Something went wrong. Please try again.');
    });
});

describe('useBookTicketApi', () => {
    it('books with the stored block key and contact details', async () => {
        (bookTicket as Mock).mockResolvedValue({ tin: 'TIN1' });
        const { result } = renderHook(() => useBookTicketApi());

        let response: any;
        await act(async () => {
            response = await result.current.book({ couponCode: 'SAVE10', couponAmount: 50, pgAmount: 950 });
        });

        expect(bookTicket).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            blockKey: 'BLK-1',
            contactPhone: '9876543210',
            contactEmail: 'a@b.com',
            couponCode: 'SAVE10',
            couponAmount: 50,
            pgAmount: 950,
        });
        expect(response).toEqual({ tin: 'TIN1' });
        expect(result.current.isLoading).toBe(false);
    });

    it('defaults to no coupon', async () => {
        (bookTicket as Mock).mockResolvedValue({ tin: 'TIN1' });
        const { result } = renderHook(() => useBookTicketApi());

        await act(async () => {
            await result.current.book();
        });

        expect(bookTicket).toHaveBeenCalledWith(
            expect.objectContaining({ couponCode: '', couponAmount: 0, pgAmount: undefined })
        );
    });

    it('does nothing and returns null without a block key', async () => {
        mockState.reducer.busTicket.blockKey = '';
        const { result } = renderHook(() => useBookTicketApi());

        let response: any = 'unset';
        await act(async () => {
            response = await result.current.book();
        });

        expect(response).toBeNull();
        expect(bookTicket).not.toHaveBeenCalled();
    });
});
