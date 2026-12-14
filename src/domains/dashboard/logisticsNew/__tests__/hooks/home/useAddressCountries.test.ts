import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAddressCountries } from '../../../hooks/home/useAddressCountries';

const { fetchCountriesMock, state } = vi.hoisted(() => ({
    fetchCountriesMock: vi.fn(),
    state: { reducer: { auth: { role: 'agency', id: 42 } } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../api', () => ({
    fetchCountries: fetchCountriesMock,
}));

describe('useAddressCountries', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('does not fetch when the receiver is not international', () => {
        const { result } = renderHook(() => useAddressCountries(false));
        expect(fetchCountriesMock).not.toHaveBeenCalled();
        expect(result.current).toEqual({ countryOptions: [], isLoadingCountries: false });
    });

    it('fetches countries and prepends India when missing', async () => {
        fetchCountriesMock.mockResolvedValue({
            countries: [{ name: 'UAE', alpha2Code: 'AE' }],
        });
        const { result } = renderHook(() => useAddressCountries(true));
        expect(result.current.isLoadingCountries).toBe(true);
        await waitFor(() => expect(result.current.isLoadingCountries).toBe(false));
        expect(fetchCountriesMock).toHaveBeenCalledWith({ userType: 'agency', userId: 42 });
        expect(result.current.countryOptions).toEqual([
            { label: 'India', value: 'IN' },
            { label: 'UAE', value: 'AE' },
        ]);
    });

    it('does not duplicate India and drops entries missing name or code', async () => {
        fetchCountriesMock.mockResolvedValue({
            countries: [
                { name: 'UAE', alpha2Code: 'AE' },
                { name: 'India', alpha2Code: 'IN' },
                { name: '', alpha2Code: 'XX' },
                { name: 'Nowhere', alpha2Code: '' },
            ],
        });
        const { result } = renderHook(() => useAddressCountries(true));
        await waitFor(() => expect(result.current.isLoadingCountries).toBe(false));
        expect(result.current.countryOptions).toEqual([
            { label: 'UAE', value: 'AE' },
            { label: 'India', value: 'IN' },
        ]);
    });

    it('leaves options empty when the API fails or returns no countries', async () => {
        fetchCountriesMock.mockResolvedValue(false);
        const { result } = renderHook(() => useAddressCountries(true));
        await waitFor(() => expect(result.current.isLoadingCountries).toBe(false));
        expect(result.current.countryOptions).toEqual([]);

        fetchCountriesMock.mockResolvedValue({ countries: [] });
        const second = renderHook(() => useAddressCountries(true));
        await waitFor(() => expect(second.result.current.isLoadingCountries).toBe(false));
        expect(second.result.current.countryOptions).toEqual([]);
    });
});
