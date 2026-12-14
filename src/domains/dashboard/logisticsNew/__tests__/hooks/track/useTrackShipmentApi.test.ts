import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { useTrackShipmentApi } from '../../../hooks/track/useTrackShipmentApi';

const { dispatchMock, navigateMock, trackShipmentMock, cancelOrderApiMock, state } = vi.hoisted(
    () => ({
        dispatchMock: vi.fn(),
        navigateMock: vi.fn(),
        trackShipmentMock: vi.fn(),
        cancelOrderApiMock: vi.fn(),
        state: { reducer: { auth: { role: 'agency', id: 42 } } },
    })
);

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('react-router-dom', () => ({
    useNavigate: () => navigateMock,
}));

vi.mock('../../../api', () => ({
    trackShipment: trackShipmentMock,
    cancelOrderApi: cancelOrderApiMock,
}));

const shipment = { trackingNumber: 'TRK1', status: 'IN_TRANSIT' };

describe('useTrackShipmentApi', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        trackShipmentMock.mockResolvedValue({ shipment });
    });

    it('tracks the shipment on mount and stores details', async () => {
        const { result } = renderHook(() => useTrackShipmentApi('TRK1'));
        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(trackShipmentMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'agency',
            trackingNumber: 'TRK1',
        });
        expect(result.current.shipmentDetails).toEqual(shipment);
        expect(navigateMock).not.toHaveBeenCalled();
    });

    it('navigates to order history when tracking fails', async () => {
        trackShipmentMock.mockResolvedValue(false);
        const { result } = renderHook(() => useTrackShipmentApi('BAD'));
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(navigateMock).toHaveBeenCalledWith(
            `/${paths.logistics.index}/${paths.logistics.orderHistory}`
        );
        expect(result.current.shipmentDetails).toBeUndefined();
    });

    it('cancelOrder cancels, re-tracks and shows a success toast', async () => {
        cancelOrderApiMock.mockResolvedValue({});
        const { result } = renderHook(() => useTrackShipmentApi('TRK1'));
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        trackShipmentMock.mockClear();

        await act(async () => {
            await result.current.cancelOrder('ORD1');
        });

        expect(cancelOrderApiMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'agency',
            orderId: 'ORD1',
        });
        expect(trackShipmentMock).toHaveBeenCalledTimes(1);
        expect(dispatchMock).toHaveBeenCalledWith(
            showToast({
                description: 'Order cancellation request submitted successfully.',
                variant: 'success',
            })
        );
        expect(result.current.isCancelLoading).toBe(false);
    });

    it('cancelOrder failure does not re-track or toast success', async () => {
        cancelOrderApiMock.mockResolvedValue(false);
        const { result } = renderHook(() => useTrackShipmentApi('TRK1'));
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        trackShipmentMock.mockClear();
        await act(async () => {
            await result.current.cancelOrder('ORD1');
        });
        expect(trackShipmentMock).not.toHaveBeenCalled();
        expect(dispatchMock).not.toHaveBeenCalled();
        expect(result.current.isCancelLoading).toBe(false);
    });

    it('cancelOrder sets isCancelLoading while pending', async () => {
        let resolve!: (v: any) => void;
        cancelOrderApiMock.mockReturnValue(new Promise(r => {
            resolve = r;
        }));
        const { result } = renderHook(() => useTrackShipmentApi('TRK1'));
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        let p: Promise<void>;
        act(() => {
            p = result.current.cancelOrder('ORD1');
        });
        expect(result.current.isCancelLoading).toBe(true);
        await act(async () => {
            resolve(false);
            await p;
        });
        expect(result.current.isCancelLoading).toBe(false);
    });

    describe('mobileNumberFormatter', () => {
        const fmt = () => renderHook(() => useTrackShipmentApi('TRK1')).result.current.mobileNumberFormatter;

        it('returns null for empty input', () => {
            expect(fmt()(undefined)).toBeNull();
            expect(fmt()('')).toBeNull();
        });

        it('converts a UAE local number to international format', () => {
            expect(fmt()('0501234567')).toBe('+971 501234567');
        });

        it('formats a UAE international number', () => {
            expect(fmt()('+971 50 123 4567')).toBe('+971 501234567');
        });

        it('returns short/local numbers unchanged', () => {
            expect(fmt()('9876543210')).toBe('9876543210');
        });

        it('keeps the Indian country code as +91', () => {
            // BUG: useTrackShipmentApi.ts:78 greedy /^(\d{1,3})(\d+)$/ always takes
            // 3 digits as country code, producing "+919 876543210".
            expect(fmt()('+91 9876543210')).toBe('+91 9876543210');
        });
    });
});
