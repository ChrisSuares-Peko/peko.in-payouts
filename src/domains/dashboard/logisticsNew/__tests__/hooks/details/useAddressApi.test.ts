import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useFetchAddressApi } from '../../../hooks/details/useAddressApi';
import { updateShipmentDetails } from '../../../slice/logisticsSlice';

const { dispatchMock, setValuesMock, getSavedAddressApiMock, state, formValues } = vi.hoisted(
    () => ({
        dispatchMock: vi.fn(),
        setValuesMock: vi.fn(),
        getSavedAddressApiMock: vi.fn(),
        state: { reducer: { auth: { role: 'agency', id: 42 } } },
        formValues: {
            senderName: 'keep',
            receiverName: 'keep',
            senderAddressId: 11,
            receiverAddressId: 22,
            items: [],
        } as any,
    })
);

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('formik', () => ({
    useFormikContext: () => ({ setValues: setValuesMock, values: formValues }),
}));

vi.mock('../../../api/address', () => ({
    getSavedAddressApi: getSavedAddressApiMock,
}));

const fullAddress = {
    id: 5,
    name: 'Home',
    country: 'India',
    countryCode: 'IN',
    city: 'Kochi',
    state: 'Kerala',
    addressLine1: 'Line 1',
    addressLine2: 'Line 2',
    zipCode: '682001',
    phoneNumber: '9876543210',
    phoneCode: '+91',
    email: 'h@x.com',
};

describe('useFetchAddressApi', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getSavedAddressApiMock.mockResolvedValue({ addresses: [fullAddress] });
    });

    it('fetches addresses for the receiver flag and maps them to options', async () => {
        const { result } = renderHook(() => useFetchAddressApi(true));
        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(getSavedAddressApiMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'agency',
            isReceiver: true,
        });
        expect(result.current.addressOptions).toHaveLength(1);
        expect(result.current.addressOptions[0].label).toBe('Home');
        expect(JSON.parse(result.current.addressOptions[0].value as string)).toEqual({
            id: 5,
            name: 'Home',
            country: 'India',
            countryCode: 'IN',
            city: 'Kochi',
            state: 'Kerala',
            address1: 'Line 1',
            address2: 'Line 2',
            zipCode: '682001',
            phoneNumber: '9876543210',
            phoneCode: '+91',
            email: 'h@x.com',
        });
    });

    it('fills defaults for sparse addresses (id from index)', async () => {
        getSavedAddressApiMock.mockResolvedValue({
            addresses: [fullAddress, { name: 'Bare', addressLine1: 'X' }],
        });
        const { result } = renderHook(() => useFetchAddressApi(false));
        await waitFor(() => expect(result.current.addressOptions).toHaveLength(2));
        const parsed = JSON.parse(result.current.addressOptions[1].value as string);
        expect(parsed).toEqual({
            id: 200,
            name: 'Bare',
            country: '',
            countryCode: '',
            city: '',
            state: '',
            address1: 'X',
            address2: '',
            zipCode: '',
            phoneNumber: '',
            phoneCode: '',
            email: '',
        });
    });

    it('does not turn a missing addressLine1 into the string "undefined"', async () => {
        getSavedAddressApiMock.mockResolvedValue({ addresses: [{ id: 1, name: 'NoLine' }] });
        const { result } = renderHook(() => useFetchAddressApi(false));
        await waitFor(() => expect(result.current.addressOptions).toHaveLength(1));
        const parsed = JSON.parse(result.current.addressOptions[0].value as string);
        // BUG: useAddressApi.ts:41 uses `${address?.addressLine1}` -> "undefined"
        expect(parsed.address1).toBe('');
    });

    it('keeps empty options and stops loading when the API fails', async () => {
        getSavedAddressApiMock.mockResolvedValue(false);
        const { result } = renderHook(() => useFetchAddressApi(true));
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.addressOptions).toEqual([]);
    });

    it('selecting a receiver address fills receiver fields and dispatches city details', async () => {
        const { result } = renderHook(() => useFetchAddressApi(true));
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        act(() => {
            result.current.handleOnSelectAddress(result.current.addressOptions[0].value as string);
        });

        expect(setValuesMock).toHaveBeenCalledWith({
            ...formValues,
            receiverName: 'Home',
            receiverPhone: '9876543210',
            receiverEmail: 'h@x.com',
            receiverAddressLine: 'Line 1',
            receiverAddressLine2: 'Line 2',
            receiverZipCode: '682001',
            receiverAddressId: 5,
            receiverPhoneCode: '+91',
        });
        expect(dispatchMock).toHaveBeenCalledWith(
            updateShipmentDetails({
                destinationCity: {
                    city: 'Kochi',
                    state: 'Kerala',
                    countryCode: 'IN',
                    countryName: 'India',
                },
            })
        );
    });

    it('defaults receiver phone code to +91 and skips dispatch when no city data', () => {
        const { result } = renderHook(() => useFetchAddressApi(true));
        act(() => {
            result.current.handleOnSelectAddress(JSON.stringify({ id: 9, name: 'N' }));
        });
        expect(setValuesMock).toHaveBeenCalledWith(
            expect.objectContaining({ receiverPhoneCode: '+91', receiverAddressId: 9 })
        );
        expect(dispatchMock).not.toHaveBeenCalled();
    });

    it('selecting a sender address fills sender fields without dispatching', async () => {
        const { result } = renderHook(() => useFetchAddressApi(false));
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        act(() => {
            result.current.handleOnSelectAddress(result.current.addressOptions[0].value as string);
        });
        expect(setValuesMock).toHaveBeenCalledWith({
            ...formValues,
            senderName: 'Home',
            senderPhone: '9876543210',
            senderEmail: 'h@x.com',
            senderAddressLine: 'Line 1',
            senderAddressLine2: 'Line 2',
            senderZipCode: '682001',
            senderAddressId: 5,
        });
        expect(dispatchMock).not.toHaveBeenCalled();
    });

    it('ignores invalid JSON on select', () => {
        const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
        const { result } = renderHook(() => useFetchAddressApi(true));
        act(() => {
            result.current.handleOnSelectAddress('not-json');
        });
        expect(setValuesMock).not.toHaveBeenCalled();
        logSpy.mockRestore();
    });

    it('clearing receiver resets receiver fields including the saved address id', () => {
        const { result } = renderHook(() => useFetchAddressApi(true));
        act(() => {
            result.current.handleOnClearAddress();
        });
        const arg = setValuesMock.mock.calls[0][0];
        expect(arg).toEqual(
            expect.objectContaining({
                senderName: 'keep',
                receiverName: '',
                receiverEmail: '',
                receiverPhone: '',
                receiverAddressLine: '',
                receiverAddressLine2: '',
                receiverZipCode: '',
            })
        );
        // BUG: useAddressApi.ts:95-104 leaves receiverAddressId set, so a later
        // "save address" would update the previously selected saved address.
        expect(arg.receiverAddressId ?? null).toBeNull();
    });

    it('clearing sender resets sender fields including the saved address id', () => {
        const { result } = renderHook(() => useFetchAddressApi(false));
        act(() => {
            result.current.handleOnClearAddress();
        });
        const arg = setValuesMock.mock.calls[0][0];
        expect(arg).toEqual(
            expect.objectContaining({
                receiverName: 'keep',
                senderName: '',
                senderEmail: '',
                senderPhone: '',
                senderAddressLine: '',
                senderAddressLine2: '',
                senderZipCode: '',
            })
        );
        // BUG: useAddressApi.ts:105-114 leaves senderAddressId set.
        expect(arg.senderAddressId ?? null).toBeNull();
    });

    it('exposes searchKey / selectedIndex state setters', () => {
        const { result } = renderHook(() => useFetchAddressApi(true));
        act(() => {
            result.current.setSearchKey('abc');
            result.current.setSelectedIndex(2);
        });
        expect(result.current.searchKey).toBe('abc');
        expect(result.current.selectedIndex).toBe(2);
    });
});
