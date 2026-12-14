import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSaveAddressApi } from '../../../hooks/details/useSaveAddressApi';

const { saveAddressApiMock, state } = vi.hoisted(() => ({
    saveAddressApiMock: vi.fn(),
    state: { reducer: { auth: { role: 'agency', id: 42 } } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../api/address', () => ({
    saveAddressApi: saveAddressApiMock,
}));

const address = {
    name: 'Alice',
    addressLine: 'Line 1',
    addressLine2: 'Line 2',
    city: 'Kochi',
    countryCode: 'IN',
    country: 'India',
    mobile: '9876543210',
    postCode: '682001',
    phoneCode: '+971',
};

describe('useSaveAddressApi', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('saves a sender address with isReceiver 0 and returns the response', async () => {
        saveAddressApiMock.mockResolvedValue({ id: 1 });
        const { result } = renderHook(() => useSaveAddressApi());
        expect(result.current.isLoading).toBe(true);

        let res: any;
        await act(async () => {
            res = await result.current.handleSenderAddress(address, 9);
        });

        expect(saveAddressApiMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'agency',
            id: 9,
            name: 'Alice',
            addressLine1: 'Line 1',
            addressLine2: 'Line 2',
            city: 'Kochi',
            countryCode: 'IN',
            country: 'India',
            default: 0,
            phoneNumber: '9876543210',
            zipCode: '682001',
            isReceiver: 0,
        });
        expect(res).toEqual({ id: 1 });
        expect(result.current.isLoading).toBe(false);
    });

    it('saves a receiver address with isReceiver 1 and phoneCode', async () => {
        saveAddressApiMock.mockResolvedValue({ id: 2 });
        const { result } = renderHook(() => useSaveAddressApi());
        await act(async () => {
            await result.current.handleRecieverAddress(address, 3);
        });
        expect(saveAddressApiMock).toHaveBeenCalledWith(
            expect.objectContaining({ id: 3, isReceiver: 1, phoneCode: '+971', default: 0 })
        );
    });

    it('sends id undefined for a new address and defaults optional fields', async () => {
        saveAddressApiMock.mockResolvedValue({ id: 3 });
        const { result } = renderHook(() => useSaveAddressApi());
        await act(async () => {
            await result.current.handleRecieverAddress(
                { ...address, addressLine2: undefined, countryCode: undefined as any, country: undefined as any },
                null
            );
        });
        expect(saveAddressApiMock).toHaveBeenCalledWith(
            expect.objectContaining({ id: undefined, addressLine2: '', countryCode: '', country: '' })
        );
    });

    it('returns false and clears loading when saving fails', async () => {
        saveAddressApiMock.mockResolvedValue(false);
        const { result } = renderHook(() => useSaveAddressApi());
        let s: any;
        let r: any;
        await act(async () => {
            s = await result.current.handleSenderAddress(address, null);
            r = await result.current.handleRecieverAddress(address, null);
        });
        expect(s).toBe(false);
        expect(r).toBe(false);
        expect(result.current.isLoading).toBe(false);
    });
});
