import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import { setPaymentData } from '../../../payments/slices/payment';
import usePayment from '../../hooks/usePayment';
import {
    updateDestinationAddress,
    updateItems,
    updateOriginAddress,
} from '../../slice/logisticsSlice';

const {
    dispatchMock,
    navigateMock,
    checkAgencyBalanceMock,
    getSurchargeMock,
    handleSenderAddressMock,
    handleRecieverAddressMock,
    store,
} = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    navigateMock: vi.fn(),
    checkAgencyBalanceMock: vi.fn(),
    getSurchargeMock: vi.fn(),
    handleSenderAddressMock: vi.fn(),
    handleRecieverAddressMock: vi.fn(),
    store: { state: {} as any },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(store.state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('react-router-dom', () => ({
    useNavigate: () => navigateMock,
}));

vi.mock('../../api', () => ({
    checkAgencyBalance: checkAgencyBalanceMock,
}));

vi.mock('@src/services/surcharge', () => ({
    getSurcharge: getSurchargeMock,
}));

vi.mock('../../hooks/details/useSaveAddressApi', () => ({
    useSaveAddressApi: () => ({
        isLoading: false,
        handleSenderAddress: handleSenderAddressMock,
        handleRecieverAddress: handleRecieverAddressMock,
    }),
}));

const company = {
    deliveryCompanyId: 7,
    courierName: 'BlueDart',
    serviceType: 'Express',
    deliveryType: 'Air',
    avgDeliveryTime: '2 days',
    price: 500,
    logo: 'logo.png',
};

const buildState = (overrides: any = {}, type: 'domestic' | 'international' = 'domestic') => ({
    reducer: {
        auth: { role: 'agency', id: 42 },
        logisticsV3: {
            shipmentType: type,
            selectedDeliveryCompany: null,
            shipmentDetails: {
                deliveredTxnId: 'TXN-1',
                height: 10,
                length: 20,
                weight: 2,
                width: 15,
                originCity: { city: 'Kochi', state: 'Kerala', countryCode: 'IN', countryName: 'India' },
                destinationCity: {
                    city: 'Mumbai',
                    state: 'Maharashtra',
                    countryCode: 'IN',
                    countryName: 'India',
                },
                originPostCode: '682001',
                destinationPostCode: '400001',
                isReturn: false,
                ...overrides,
            },
        },
    },
});

const values: any = {
    senderAddressId: 11,
    senderName: 'Alice',
    senderPhone: '9876543210',
    senderEmail: 'alice@x.com',
    senderAddressLine: '1 MG Road',
    senderAddressLine2: 'Near Park',
    senderZipCode: '682001',
    receiverAddressId: 22,
    receiverName: 'Bob',
    receiverPhone: '9123456780',
    receiverEmail: 'bob@x.com',
    receiverAddressLine: '2 Marine Drive',
    receiverAddressLine2: '',
    receiverZipCode: '400001',
    receiverPhoneCode: '+91',
    items: [{ name: 'Book', price: '100', quantity: '1', hsn: '4901' }],
    recieverSaveAddress: false,
    senderSaveAddress: false,
    consentAgreed: true,
};

const paymentDispatch = () =>
    dispatchMock.mock.calls.map(c => c[0]).find(a => a.type === setPaymentData.type);

describe('usePayment', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        store.state = buildState();
        checkAgencyBalanceMock.mockResolvedValue(true);
        getSurchargeMock.mockResolvedValue({ surcharge: '10.5', corporateCashback: '3' });
        handleSenderAddressMock.mockResolvedValue({});
        handleRecieverAddressMock.mockResolvedValue({});
        sessionStorage.clear();
    });

    afterEach(() => {
        sessionStorage.clear();
    });

    it('starts with isLoading false', () => {
        const { result } = renderHook(() => usePayment());
        expect(result.current.isLoading).toBe(false);
    });

    it('dispatches origin/destination/items updates from form values', async () => {
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });

        expect(dispatchMock).toHaveBeenCalledWith(
            updateOriginAddress({
                senderName: 'Alice',
                senderAddressLine: '1 MG Road',
                senderZipCode: '682001',
                senderPhone: '9876543210',
                senderAddressId: 11,
            })
        );
        expect(dispatchMock).toHaveBeenCalledWith(
            updateDestinationAddress({
                receiverName: 'Bob',
                receiverPhone: '9123456780',
                receiverAddressLine: '2 Marine Drive',
                receiverZipCode: '400001',
                receiverPhoneCode: '+91',
                receiverAddressId: 22,
            })
        );
        expect(dispatchMock).toHaveBeenCalledWith(updateItems({ items: values.items }));
    });

    it('defaults missing address ids to null', async () => {
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(
                { ...values, senderAddressId: undefined, receiverAddressId: undefined },
                company
            );
        });
        const origin = dispatchMock.mock.calls
            .map(c => c[0])
            .find(a => a.type === updateOriginAddress.type);
        const dest = dispatchMock.mock.calls
            .map(c => c[0])
            .find(a => a.type === updateDestinationAddress.type);
        expect(origin.payload.senderAddressId).toBeNull();
        expect(dest.payload.receiverAddressId).toBeNull();
    });

    it('checks balance and surcharge with the selected company price', async () => {
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });

        expect(checkAgencyBalanceMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'agency',
            amount: 500,
        });
        expect(getSurchargeMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'agency',
            amount: 500,
            accessKey: 'shipment_services',
        });
    });

    it('prefers the store selectedDeliveryCompany over the passed company', async () => {
        store.state.reducer.logisticsV3.selectedDeliveryCompany = { ...company, price: 900 };
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });
        expect(checkAgencyBalanceMock).toHaveBeenCalledWith(
            expect.objectContaining({ amount: 900 })
        );
    });

    it('builds the domestic payment payload, bill summary and navigates to payments', async () => {
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });

        const action = paymentDispatch();
        expect(action).toBeDefined();
        const p = action.payload;
        expect(p.title).toBe('Bill Summary');
        expect(p.url).toBe('travel/logistics_V3/payment');
        expect(p.totalAmount).toBeCloseTo(510.5);
        expect(p.earningCashbackAmount).toBe(3);
        expect(p.billSummary).toEqual([
            { key: 'Service name', value: 'Logistics' },
            { key: 'Origin Address', value: '1 MG Road, Kochi, Kerala, 682001' },
            { key: 'Destination Address', value: '2 Marine Drive, Mumbai, Maharashtra, 400001' },
            { key: 'Amount', value: '500.00' },
        ]);
        expect(p.paymentSummary).toEqual([
            { key: 'Subtotal', value: '₹500.00' },
            { key: 'Platform fee', value: '₹10.50' },
        ]);
        expect(p.payload).toEqual(
            expect.objectContaining({
                userId: 42,
                userType: 'agency',
                amount: 500,
                items: values.items,
                accessKey: 'shipment_services',
                isReturn: false,
                isInternational: false,
                consentAgreed: true,
                businessPanUrl: null,
                shipmentDetails: { weight: 2, width: 15, height: 10, length: 20 },
                deliveryPartnerData: {
                    deliveryCompanyId: 7,
                    courierName: 'BlueDart',
                    logo: 'logo.png',
                    serviceType: 'Express',
                    deliveryType: 'Air',
                    avgDeliveryTime: '2 days',
                },
            })
        );
        expect(p.payload.originAddress).toEqual({
            name: 'Alice',
            mobile: '9876543210',
            email: 'alice@x.com',
            city: 'Kochi',
            state: 'Kerala',
            countryCode: 'IN',
            countryName: 'India',
            addressLine: '1 MG Road',
            addressLine2: 'Near Park',
            postCode: '682001',
        });
        expect(p.payload.destinationAddress).toEqual({
            name: 'Bob',
            mobile: '9123456780',
            email: 'bob@x.com',
            city: 'Mumbai',
            state: 'Maharashtra',
            countryCode: 'IN',
            countryName: 'India',
            addressLine: '2 Marine Drive',
            addressLine2: '',
            postCode: '400001',
        });
        expect(navigateMock).toHaveBeenCalledWith(paths.dashboard.payments);
        expect(result.current.isLoading).toBe(false);
    });

    it('nulls optional delivery partner fields and passes businessPanUrl through', async () => {
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(
                { ...values, businessPanUrl: 'https://pan.pdf' } as any,
                { deliveryCompanyId: 1, courierName: 'X', price: 100 } as any
            );
        });
        const p = paymentDispatch().payload.payload;
        expect(p.deliveryPartnerData).toEqual({
            deliveryCompanyId: 1,
            courierName: 'X',
            logo: null,
            serviceType: null,
            deliveryType: null,
            avgDeliveryTime: null,
        });
        expect(p.businessPanUrl).toBe('https://pan.pdf');
    });

    it('stores shipment service details in sessionStorage for analytics', async () => {
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });
        expect(JSON.parse(sessionStorage.getItem('service_details')!)).toEqual({
            serviceDetails: {
                length: 20,
                breadth: 15,
                height: 10,
                weight: 2,
                orgin_city: 'Kochi',
                destination_city: 'Mumbai',
                price: 500,
                vendor_name: 'BlueDart',
            },
        });
    });

    it('treats a missing surcharge as zero platform fee and zero cashback', async () => {
        getSurchargeMock.mockResolvedValue({ corporateCashback: '5' });
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });
        const p = paymentDispatch().payload;
        expect(p.totalAmount).toBe(500);
        expect(p.earningCashbackAmount).toBe(0);
        expect(p.paymentSummary[1]).toEqual({ key: 'Platform fee', value: '₹0.00' });
    });

    it('builds the international payload and country-only address text', async () => {
        store.state = buildState(
            {
                originPostCode: '',
                destinationPostCode: '',
                destinationCity: { city: 'Dubai', countryCode: 'AE', countryName: 'UAE' },
            },
            'international'
        );
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });
        const p = paymentDispatch().payload;
        expect(p.billSummary[1]).toEqual({ key: 'Origin Address', value: 'Kochi, India' });
        expect(p.billSummary[2]).toEqual({ key: 'Destination Address', value: 'Dubai, UAE' });
        expect(p.payload.isInternational).toBe(true);
        expect(p.payload.destinationAddress.countryCode).toBe('AE');
        expect(p.payload.destinationAddress.state).toBe('');
    });

    it('does not default an international destination to India', async () => {
        store.state = buildState(
            { destinationCity: { countryName: 'UAE' } },
            'international'
        );
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });
        const dest = paymentDispatch().payload.payload.destinationAddress;
        expect(dest.countryCode).toBe('');
        expect(dest.countryName).toBe('UAE');
        expect(dest.city).toBe('');
    });

    it('builds a return payload without requiring form values', async () => {
        store.state = buildState({ isReturn: true });
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(undefined, company);
        });
        const p = paymentDispatch().payload;
        expect(p.payload).toEqual({
            deliveryPartnerData: expect.objectContaining({ deliveryCompanyId: 7 }),
            deliveredTxnId: 'TXN-1',
            accessKey: 'shipment_services',
            currentUrl: window.location.href,
            isReturn: true,
            amount: 500,
        });
        expect(p.billSummary[1].value).toBe('Kochi, Kerala, 682001');
        expect(navigateMock).toHaveBeenCalledWith(paths.dashboard.payments);
        expect(result.current.isLoading).toBe(false);
        // no address/items dispatches without values
        expect(
            dispatchMock.mock.calls.some(c => c[0].type === updateOriginAddress.type)
        ).toBe(false);
    });

    it('resets loading and stops when no company is available', async () => {
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, undefined);
        });
        expect(checkAgencyBalanceMock).not.toHaveBeenCalled();
        expect(navigateMock).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
    });

    it('stops when domestic destination postcode is missing', async () => {
        store.state = buildState({ destinationPostCode: '' });
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });
        expect(checkAgencyBalanceMock).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
    });

    it('stops when domestic origin postcode is missing', async () => {
        store.state = buildState({ originPostCode: '' });
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });
        expect(checkAgencyBalanceMock).not.toHaveBeenCalled();
    });

    it('stops when international destination has no country', async () => {
        store.state = buildState({ destinationCity: { city: 'Dubai' } }, 'international');
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });
        expect(checkAgencyBalanceMock).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
    });

    it('stops when balance check fails', async () => {
        checkAgencyBalanceMock.mockResolvedValue(false);
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });
        expect(getSurchargeMock).not.toHaveBeenCalled();
        expect(paymentDispatch()).toBeUndefined();
        expect(navigateMock).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
    });

    it('stops when surcharge lookup fails', async () => {
        getSurchargeMock.mockResolvedValue(false);
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });
        expect(paymentDispatch()).toBeUndefined();
        expect(navigateMock).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
    });

    it('saves sender and receiver addresses when requested', async () => {
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(
                { ...values, senderSaveAddress: true, recieverSaveAddress: true },
                company
            );
        });
        expect(handleSenderAddressMock).toHaveBeenCalledWith(
            {
                name: 'Alice',
                addressLine: '1 MG Road',
                addressLine2: 'Near Park',
                mobile: '9876543210',
                postCode: '682001',
                phoneCode: '+91',
                city: 'Kochi',
                country: 'India',
                countryCode: 'IN',
            },
            11
        );
        expect(handleRecieverAddressMock).toHaveBeenCalledWith(
            {
                name: 'Bob',
                addressLine: '2 Marine Drive',
                addressLine2: '',
                mobile: '9123456780',
                postCode: '400001',
                phoneCode: '+91',
                city: 'Mumbai',
                country: 'India',
                countryCode: 'IN',
            },
            22
        );
    });

    it('does not save addresses when not requested', async () => {
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(values, company);
        });
        expect(handleSenderAddressMock).not.toHaveBeenCalled();
        expect(handleRecieverAddressMock).not.toHaveBeenCalled();
    });

    it('skips saving an address when the city is unknown', async () => {
        store.state = buildState({ originCity: {}, destinationCity: {} });
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(
                { ...values, senderSaveAddress: true, recieverSaveAddress: true },
                company
            );
        });
        expect(handleSenderAddressMock).not.toHaveBeenCalled();
        expect(handleRecieverAddressMock).not.toHaveBeenCalled();
    });

    it('resets isLoading when called without values on a non-return shipment', async () => {
        const { result } = renderHook(() => usePayment());
        await act(async () => {
            await result.current.handleLogisticsSubmission(undefined, company);
        });
        expect(paymentDispatch()).toBeUndefined();
        expect(navigateMock).not.toHaveBeenCalled();
        // BUG: usePayment.ts:241 returns early without setIsLoading(false)
        expect(result.current.isLoading).toBe(false);
    });
});
