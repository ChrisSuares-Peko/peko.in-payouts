import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import { usePinLookup } from '../../../hooks/home/usePinLookup';

const { dispatchMock, lookupPostcodeApiMock, lookupInternationalPostcodeApiMock, state } =
    vi.hoisted(() => ({
        dispatchMock: vi.fn(),
        lookupPostcodeApiMock: vi.fn(),
        lookupInternationalPostcodeApiMock: vi.fn(),
        state: { reducer: { auth: { role: 'agency', id: 42 } } },
    }));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../api', () => ({
    lookupPostcodeApi: lookupPostcodeApiMock,
    lookupInternationalPostcodeApi: lookupInternationalPostcodeApiMock,
}));

const flush = async (ms = 600) => {
    await act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });
};

describe('usePinLookup', () => {
    const setFieldValue = vi.fn();

    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
        lookupPostcodeApiMock.mockResolvedValue({ city: 'Kochi', state: 'Kerala' });
        lookupInternationalPostcodeApiMock.mockResolvedValue({ city: 'Dubai', state: 'DU' });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('ignores domestic pins shorter than 6 digits', async () => {
        const { result } = renderHook(() => usePinLookup());
        act(() => result.current.handlePinLookup('68200', setFieldValue));
        act(() => result.current.handlePinLookup('', setFieldValue));
        await flush(1000);
        expect(lookupPostcodeApiMock).not.toHaveBeenCalled();
        expect(setFieldValue).not.toHaveBeenCalled();
    });

    it('international pins need only 3 characters', async () => {
        const { result } = renderHook(() => usePinLookup());
        act(() => result.current.handlePinLookup('12', setFieldValue, 'AE'));
        await flush();
        expect(lookupInternationalPostcodeApiMock).not.toHaveBeenCalled();

        act(() => result.current.handlePinLookup('123', setFieldValue, 'AE'));
        await flush();
        expect(lookupInternationalPostcodeApiMock).toHaveBeenCalledWith({
            userType: 'agency',
            userId: 42,
            postcode: '123',
            countryCode: 'AE',
        });
        expect(lookupPostcodeApiMock).not.toHaveBeenCalled();
        expect(setFieldValue).toHaveBeenCalledWith('city', 'Dubai');
        expect(setFieldValue).toHaveBeenCalledWith('state', 'DU');
    });

    it('debounces domestic lookup and sets city/state', async () => {
        const { result } = renderHook(() => usePinLookup());
        act(() => result.current.handlePinLookup('682001', setFieldValue));
        await flush(599);
        expect(lookupPostcodeApiMock).not.toHaveBeenCalled();
        await flush(1);
        expect(lookupPostcodeApiMock).toHaveBeenCalledWith({
            userType: 'agency',
            userId: 42,
            postcode: '682001',
        });
        expect(setFieldValue).toHaveBeenCalledWith('city', 'Kochi');
        expect(setFieldValue).toHaveBeenCalledWith('state', 'Kerala');
        expect(result.current.isLookingUp).toBe(false);
        expect(dispatchMock).not.toHaveBeenCalled();
    });

    it('only the latest pin is looked up', async () => {
        const { result } = renderHook(() => usePinLookup());
        act(() => result.current.handlePinLookup('682001', setFieldValue));
        await flush(300);
        act(() => result.current.handlePinLookup('682002', setFieldValue));
        await flush();
        expect(lookupPostcodeApiMock).toHaveBeenCalledTimes(1);
        expect(lookupPostcodeApiMock).toHaveBeenCalledWith(
            expect.objectContaining({ postcode: '682002' })
        );
    });

    it('clears fields and shows an error toast when not found', async () => {
        lookupPostcodeApiMock.mockResolvedValue(false);
        const { result } = renderHook(() => usePinLookup());
        act(() => result.current.handlePinLookup('999999', setFieldValue));
        await flush();
        expect(setFieldValue).toHaveBeenCalledWith('city', '');
        expect(setFieldValue).toHaveBeenCalledWith('state', '');
        expect(dispatchMock).toHaveBeenCalledWith(
            showToast({ description: 'City/State not found for this pincode', variant: 'error' })
        );
        expect(result.current.isLookingUp).toBe(false);
    });

    it('sets isLookingUp while the request is pending', async () => {
        let resolve!: (v: any) => void;
        lookupPostcodeApiMock.mockReturnValue(new Promise(r => {
            resolve = r;
        }));
        const { result } = renderHook(() => usePinLookup());
        act(() => result.current.handlePinLookup('682001', setFieldValue));
        await flush();
        expect(result.current.isLookingUp).toBe(true);
        await act(async () => {
            resolve({ city: 'Kochi', state: 'Kerala' });
        });
        expect(result.current.isLookingUp).toBe(false);
    });

    it('cancels the pending lookup on unmount', async () => {
        const { result, unmount } = renderHook(() => usePinLookup());
        act(() => result.current.handlePinLookup('682001', setFieldValue));
        unmount();
        await flush();
        expect(lookupPostcodeApiMock).not.toHaveBeenCalled();
    });
});
