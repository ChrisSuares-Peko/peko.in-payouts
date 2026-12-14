import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useCityListingApi } from '../../../hooks/home/useCityListingApi';
import { updateShipmentDetails } from '../../../slice/logisticsSlice';

const { dispatchMock, cityListingMock, cityDetailsMock, state } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    cityListingMock: vi.fn(),
    cityDetailsMock: vi.fn(),
    state: { reducer: { auth: { role: 'agency', id: 42 } } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../api', () => ({
    cityListing: cityListingMock,
    cityDetails: cityDetailsMock,
}));

const details = { city: 'Kochi', state: 'Kerala', countryCode: 'IN', countryName: 'India' };

describe('useCityListingApi', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('getCityList skips the API for empty search text', async () => {
        const { result } = renderHook(() => useCityListingApi());
        await act(async () => {
            await result.current.getCityList('');
        });
        expect(cityListingMock).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
    });

    it('getCityList stores cities from the API', async () => {
        const cities = [{ label: 'Kochi', value: 'p1' }];
        cityListingMock.mockResolvedValue({ cities });
        const { result } = renderHook(() => useCityListingApi());
        await act(async () => {
            await result.current.getCityList('Ko');
        });
        expect(cityListingMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'agency',
            searchText: 'Ko',
        });
        expect(result.current.cityList).toEqual(cities);
        expect(result.current.isLoading).toBe(false);
    });

    it('getCityList keeps the previous list on failure', async () => {
        const { result } = renderHook(() => useCityListingApi());
        act(() => result.current.setcityList([{ label: 'Old', value: 'o' }]));
        cityListingMock.mockResolvedValue(false);
        await act(async () => {
            await result.current.getCityList('Ko');
        });
        expect(result.current.cityList).toEqual([{ label: 'Old', value: 'o' }]);
        expect(result.current.isLoading).toBe(false);
    });

    it('getCityDetails skips the API for empty placeId', async () => {
        const { result } = renderHook(() => useCityListingApi());
        await act(async () => {
            await result.current.getCityDetails('', true);
        });
        expect(cityDetailsMock).not.toHaveBeenCalled();
    });

    it('getCityDetails dispatches originCity for origin', async () => {
        cityDetailsMock.mockResolvedValue(details);
        const { result } = renderHook(() => useCityListingApi());
        await act(async () => {
            await result.current.getCityDetails('p1', true);
        });
        expect(cityDetailsMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'agency',
            placeId: 'p1',
        });
        expect(dispatchMock).toHaveBeenCalledWith(updateShipmentDetails({ originCity: details }));
        expect(result.current.isLoading).toBe(false);
    });

    it('getCityDetails dispatches destinationCity for destination', async () => {
        cityDetailsMock.mockResolvedValue(details);
        const { result } = renderHook(() => useCityListingApi());
        await act(async () => {
            await result.current.getCityDetails('p2', false);
        });
        expect(dispatchMock).toHaveBeenCalledWith(
            updateShipmentDetails({ destinationCity: details })
        );
    });

    it('getCityDetails does not dispatch on failure', async () => {
        cityDetailsMock.mockResolvedValue(false);
        const { result } = renderHook(() => useCityListingApi());
        await act(async () => {
            await result.current.getCityDetails('p2', false);
        });
        expect(dispatchMock).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
    });
});
