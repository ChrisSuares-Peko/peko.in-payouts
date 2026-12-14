import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSavedAddresses } from '../../../hooks/home/useSavedAddresses';

const { getSavedAddressApiMock, state } = vi.hoisted(() => ({
    getSavedAddressApiMock: vi.fn(),
    state: { reducer: { auth: { role: 'agency', id: 42 } } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../api/address', () => ({
    getSavedAddressApi: getSavedAddressApiMock,
}));

const addr = {
    id: 5,
    name: 'Home',
    country: 'India',
    countryCode: 'IN',
    state: 'Kerala',
    city: 'Kochi',
    addressLine1: 'L1',
    addressLine2: 'L2',
    zipCode: '682001',
    phoneNumber: '98765',
    phoneCode: '+91',
    email: 'e@x.com',
};

describe('useSavedAddresses', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getSavedAddressApiMock.mockResolvedValue({ addresses: [addr, { name: 'Bare' }] });
    });

    it('fetches on mount and maps addresses to options', async () => {
        const { result } = renderHook(() => useSavedAddresses(true));
        await waitFor(() => expect(result.current.options).toHaveLength(2));
        expect(result.current.isLoading).toBe(false);
        expect(getSavedAddressApiMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'agency',
            isReceiver: true,
        });
        expect(result.current.options[0].label).toBe('Home');
        expect(JSON.parse(result.current.options[0].value)).toEqual({
            id: 5,
            name: 'Home',
            country: 'India',
            countryCode: 'IN',
            state: 'Kerala',
            city: 'Kochi',
            address1: 'L1',
            address2: 'L2',
            zipCode: '682001',
            phoneNumber: '98765',
            phoneCode: '+91',
            email: 'e@x.com',
        });
        expect(JSON.parse(result.current.options[1].value)).toEqual({
            id: 200,
            name: 'Bare',
            country: '',
            countryCode: '',
            state: '',
            city: '',
            address1: '',
            address2: '',
            zipCode: '',
            phoneNumber: '',
            phoneCode: '',
            email: '',
        });
    });

    it('keeps options empty when the API fails', async () => {
        getSavedAddressApiMock.mockResolvedValue(false);
        const { result } = renderHook(() => useSavedAddresses(false));
        await waitFor(() => expect(getSavedAddressApiMock).toHaveBeenCalled());
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.options).toEqual([]);
    });

    it('refetches when refreshKey changes and via refetch()', async () => {
        const { result, rerender } = renderHook(({ k }) => useSavedAddresses(false, k), {
            initialProps: { k: 0 },
        });
        await waitFor(() => expect(getSavedAddressApiMock).toHaveBeenCalledTimes(1));
        rerender({ k: 1 });
        await waitFor(() => expect(getSavedAddressApiMock).toHaveBeenCalledTimes(2));
        await act(async () => {
            await result.current.refetch();
        });
        expect(getSavedAddressApiMock).toHaveBeenCalledTimes(3);
    });

    it('parseAddress parses JSON and returns null for invalid input', async () => {
        const { result } = renderHook(() => useSavedAddresses(false));
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.parseAddress('{"id":1}')).toEqual({ id: 1 });
        expect(result.current.parseAddress('nope')).toBeNull();
    });
});
