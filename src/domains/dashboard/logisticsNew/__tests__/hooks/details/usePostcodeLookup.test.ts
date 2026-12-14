import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePostcodeLookup } from '../../../hooks/details/usePostcodeLookup';
import { updateShipmentDetails } from '../../../slice/logisticsSlice';

const { dispatchMock, lookupPostcodeApiMock, lookupInternationalPostcodeApiMock, store } =
    vi.hoisted(() => ({
        dispatchMock: vi.fn(),
        lookupPostcodeApiMock: vi.fn(),
        lookupInternationalPostcodeApiMock: vi.fn(),
        store: { state: {} as any },
    }));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(store.state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../api', () => ({
    lookupPostcodeApi: lookupPostcodeApiMock,
    lookupInternationalPostcodeApi: lookupInternationalPostcodeApiMock,
}));

const buildState = (shipmentType = 'domestic', countryCode?: string) => ({
    reducer: {
        auth: { role: 'agency', id: 42 },
        logisticsV3: {
            shipmentType,
            shipmentDetails: { destinationCity: countryCode ? { countryCode } : {} },
        },
    },
});

const flush = async (ms = 600) => {
    await act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });
};

describe('usePostcodeLookup', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
        store.state = buildState();
        lookupPostcodeApiMock.mockResolvedValue({ city: 'Kochi', state: 'Kerala' });
        lookupInternationalPostcodeApiMock.mockResolvedValue({ city: 'Dubai', state: 'Dubai' });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('does nothing for short or empty postcodes', async () => {
        const { result } = renderHook(() => usePostcodeLookup('123'));
        await flush(1000);
        expect(lookupPostcodeApiMock).not.toHaveBeenCalled();
        expect(result.current).toEqual({
            city: '',
            state: '',
            isLookingUp: false,
            isInvalid: false,
        });
    });

    it('debounces the lookup by 600ms', async () => {
        renderHook(() => usePostcodeLookup('682001'));
        await flush(599);
        expect(lookupPostcodeApiMock).not.toHaveBeenCalled();
        await flush(1);
        expect(lookupPostcodeApiMock).toHaveBeenCalledWith({
            userType: 'agency',
            userId: 42,
            postcode: '682001',
        });
    });

    it('only looks up the latest postcode when typing quickly', async () => {
        const { rerender } = renderHook(({ pc }) => usePostcodeLookup(pc), {
            initialProps: { pc: '6820' },
        });
        await flush(300);
        rerender({ pc: '682001' });
        await flush(600);
        expect(lookupPostcodeApiMock).toHaveBeenCalledTimes(1);
        expect(lookupPostcodeApiMock).toHaveBeenCalledWith(
            expect.objectContaining({ postcode: '682001' })
        );
    });

    it('sender: sets city/state and dispatches originCity with India defaults', async () => {
        const { result } = renderHook(() => usePostcodeLookup('682001'));
        await flush();
        expect(result.current.city).toBe('Kochi');
        expect(result.current.state).toBe('Kerala');
        expect(result.current.isLookingUp).toBe(false);
        expect(result.current.isInvalid).toBe(false);
        expect(dispatchMock).toHaveBeenCalledWith(
            updateShipmentDetails({
                originCity: {
                    city: 'Kochi',
                    state: 'Kerala',
                    countryCode: 'IN',
                    countryName: 'India',
                },
            })
        );
    });

    it('receiver (domestic): dispatches destinationCity city/state only', async () => {
        renderHook(() => usePostcodeLookup('400001', true));
        await flush();
        expect(lookupPostcodeApiMock).toHaveBeenCalled();
        expect(lookupInternationalPostcodeApiMock).not.toHaveBeenCalled();
        expect(dispatchMock).toHaveBeenCalledWith(
            updateShipmentDetails({ destinationCity: { city: 'Kochi', state: 'Kerala' } })
        );
    });

    it('receiver (international with country): uses the international lookup', async () => {
        store.state = buildState('international', 'AE');
        const { result } = renderHook(() => usePostcodeLookup('00000', true));
        await flush();
        expect(lookupInternationalPostcodeApiMock).toHaveBeenCalledWith({
            userType: 'agency',
            userId: 42,
            postcode: '00000',
            countryCode: 'AE',
        });
        expect(lookupPostcodeApiMock).not.toHaveBeenCalled();
        expect(result.current.city).toBe('Dubai');
    });

    it('sender in an international shipment still uses the domestic lookup', async () => {
        store.state = buildState('international', 'AE');
        renderHook(() => usePostcodeLookup('682001', false));
        await flush();
        expect(lookupPostcodeApiMock).toHaveBeenCalled();
        expect(lookupInternationalPostcodeApiMock).not.toHaveBeenCalled();
    });

    it('flags invalid and clears city/state when lookup fails', async () => {
        lookupPostcodeApiMock.mockResolvedValue(false);
        const { result } = renderHook(() => usePostcodeLookup('999999'));
        await flush();
        expect(result.current.isInvalid).toBe(true);
        expect(result.current.city).toBe('');
        expect(result.current.state).toBe('');
        expect(result.current.isLookingUp).toBe(false);
        expect(dispatchMock).not.toHaveBeenCalled();
    });

    it('resets city/state/invalid when postcode is shortened', async () => {
        lookupPostcodeApiMock.mockResolvedValue(false);
        const { result, rerender } = renderHook(({ pc }) => usePostcodeLookup(pc), {
            initialProps: { pc: '999999' },
        });
        await flush();
        expect(result.current.isInvalid).toBe(true);
        rerender({ pc: '99' });
        expect(result.current.isInvalid).toBe(false);
        expect(result.current.city).toBe('');
    });

    it('cancels the pending lookup on unmount', async () => {
        const { unmount } = renderHook(() => usePostcodeLookup('682001'));
        unmount();
        await flush();
        expect(lookupPostcodeApiMock).not.toHaveBeenCalled();
    });
});
