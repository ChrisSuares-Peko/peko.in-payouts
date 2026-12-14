import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { getBpDpDetails, getBusCities, getTripDetails } from '../../api';
import useBpDpDetailsApi from '../../hooks/useBpDpDetailsApi';
import usePhoneCodesApi from '../../hooks/usePhoneCodesApi';
import useSearchCityApi from '../../hooks/useSearchCityApi';
import useTripDetailsApi from '../../hooks/useTripDetailsApi';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: any) => unknown) =>
        selector({ reducer: { auth: { id: 7, role: 'corporate' } } }),
}));

vi.mock('@src/services/config', () => ({ ApiClient: { get: vi.fn() } }));

vi.mock('../../api', () => ({
    getBusCities: vi.fn(),
    getBpDpDetails: vi.fn(),
    getTripDetails: vi.fn(),
}));

beforeEach(() => {
    vi.clearAllMocks();
});

describe('useSearchCityApi', () => {
    it('loads cities on mount and maps them to select options', async () => {
        (getBusCities as Mock).mockResolvedValue([
            { id: 3, name: 'Bengaluru', state: 'Karnataka' },
            { id: 9, name: 'Chennai', state: 'Tamil Nadu' },
        ]);
        const { result } = renderHook(() => useSearchCityApi());

        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(getBusCities).toHaveBeenCalledWith({ userId: 7, userType: 'corporate' });
        expect(result.current.options).toEqual([
            { label: 'Bengaluru', value: 3, state: 'Karnataka', lowerLabel: 'bengaluru' },
            { label: 'Chennai', value: 9, state: 'Tamil Nadu', lowerLabel: 'chennai' },
        ]);
    });

    it('keeps an empty list when the cities cannot be loaded', async () => {
        (getBusCities as Mock).mockResolvedValue(null);
        const { result } = renderHook(() => useSearchCityApi());

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.options).toEqual([]);
    });
});

describe('useBpDpDetailsApi', () => {
    it('fetches boarding/dropping details for the trip', async () => {
        (getBpDpDetails as Mock).mockResolvedValue({ bpDetails: ['x'] });
        const { result } = renderHook(() => useBpDpDetailsApi('trip-1'));

        await waitFor(() => expect(result.current.bpDpDetails).toEqual({ bpDetails: ['x'] }));
        expect(getBpDpDetails).toHaveBeenCalledWith({ userId: 7, userType: 'corporate', id: 'trip-1' });
        expect(result.current.isLoading).toBe(false);
    });

    it('does not fetch without a trip id', () => {
        const { result } = renderHook(() => useBpDpDetailsApi(''));

        expect(getBpDpDetails).not.toHaveBeenCalled();
        expect(result.current.bpDpDetails).toBeNull();
        expect(result.current.isLoading).toBe(false);
    });
});

describe('useTripDetailsApi', () => {
    it('fetches trip details with the optional boarding/dropping ids', async () => {
        (getTripDetails as Mock).mockResolvedValue({ seats: [] });
        const { result } = renderHook(() => useTripDetailsApi('trip-1', { bpId: '10', dpId: '20' }));

        await waitFor(() => expect(result.current.tripDetails).toEqual({ seats: [] }));
        expect(getTripDetails).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            id: 'trip-1',
            bpId: '10',
            dpId: '20',
        });
    });

    it('does not fetch when skipped or without a trip id', () => {
        renderHook(() => useTripDetailsApi('trip-1', { skip: true }));
        renderHook(() => useTripDetailsApi(''));

        expect(getTripDetails).not.toHaveBeenCalled();
    });

    it('refetches when the boarding point changes', async () => {
        (getTripDetails as Mock).mockResolvedValue({ seats: [] });
        const { rerender } = renderHook(({ bpId }) => useTripDetailsApi('trip-1', { bpId }), {
            initialProps: { bpId: '10' },
        });
        await waitFor(() => expect(getTripDetails).toHaveBeenCalledTimes(1));

        rerender({ bpId: '11' });

        await waitFor(() => expect(getTripDetails).toHaveBeenCalledTimes(2));
        expect((getTripDetails as Mock).mock.calls[1][0].bpId).toBe('11');
    });
});

describe('usePhoneCodesApi', () => {
    it('loads the phone codes on mount', async () => {
        (ApiClient.get as Mock).mockResolvedValue({ data: { phoneCodes: [{ label: '+91', value: '+91' }] } });
        const { result } = renderHook(() => usePhoneCodesApi());

        await waitFor(() => expect(result.current.phoneCodes).toEqual([{ label: '+91', value: '+91' }]));
        expect(ApiClient.get).toHaveBeenCalledWith('user/general/phone-codes');
    });

    it('keeps an empty list when the request fails', async () => {
        (ApiClient.get as Mock).mockRejectedValue(new Error('network'));
        const { result } = renderHook(() => usePhoneCodesApi());

        await waitFor(() => expect(ApiClient.get).toHaveBeenCalled());
        expect(result.current.phoneCodes).toEqual([]);
    });
});
