import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCalculateRateApi } from '../../../hooks/home/useCalculateRateApi';
import { setCourierResults, updateShipmentDetails } from '../../../slice/logisticsSlice';

const { dispatchMock, calculateRateMock, calculateInternationalRateMock, store } = vi.hoisted(
    () => ({
        dispatchMock: vi.fn(),
        calculateRateMock: vi.fn(),
        calculateInternationalRateMock: vi.fn(),
        store: { state: {} as any },
    })
);

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(store.state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../api', () => ({
    calculateRate: calculateRateMock,
    calculateInternationalRate: calculateInternationalRateMock,
}));

const buildState = (courierResults: any[] = []) => ({
    reducer: {
        auth: { role: 'agency', id: 42 },
        logisticsV3: {
            courierResults,
            shipmentDetails: {
                originCity: { city: 'Kochi' },
                destinationCity: { city: 'Mumbai' },
            },
        },
    },
});

const apiCompany = {
    deliveryCompanyId: 1,
    courierName: 'DHL',
    serviceType: 'Express',
    deliveryType: 'Air',
    price: '250.5',
    avgDeliveryTime: '2d',
    logo: 'l.png',
    minWeight: 0,
    maxWeight: 10,
    extra: 'ignored',
};

const mapped = {
    deliveryCompanyId: 1,
    courierName: 'DHL',
    price: 250.5,
    serviceType: 'Express',
    deliveryType: 'Air',
    avgDeliveryTime: '2d',
    logo: 'l.png',
    minWeight: 0,
    maxWeight: 10,
};

const domestic = {
    originPostCode: '682001',
    destinationPostCode: '400001',
    weight: 2,
    length: 10,
    width: 5,
    height: 3,
    isReturn: false,
};

const intl = {
    originPostCode: '682001',
    destinationCountryCode: 'AE',
    weight: 2,
    length: 10,
    width: 5,
    height: 3,
};

describe('useCalculateRateApi', () => {
    const trackEvent = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        store.state = buildState();
        vi.stubGlobal('Moengage', { track_event: trackEvent });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('initial state without stored results', () => {
        const { result } = renderHook(() => useCalculateRateApi());
        expect(result.current.data).toBeNull();
        expect(result.current.isInital).toBe(true);
        expect(result.current.isLoading).toBe(false);
        expect(result.current.isSubmmited).toBe(false);
    });

    it('hydrates from stored courier results', () => {
        store.state = buildState([mapped]);
        const { result } = renderHook(() => useCalculateRateApi());
        expect(result.current.data).toEqual([mapped]);
        expect(result.current.isInital).toBe(false);
    });

    it('domestic: updates shipment details, calls API, maps couriers and tracks event', async () => {
        calculateRateMock.mockResolvedValue({ deliveryCompanies: [apiCompany] });
        const { result } = renderHook(() => useCalculateRateApi());

        let ret: any;
        await act(async () => {
            ret = await result.current.handleCalculateRate(domestic);
        });

        expect(dispatchMock).toHaveBeenCalledWith(
            updateShipmentDetails({
                weight: 2,
                length: 10,
                width: 5,
                height: 3,
                originPostCode: '682001',
                destinationPostCode: '400001',
            })
        );
        expect(calculateRateMock).toHaveBeenCalledWith({ userId: 42, userType: 'agency', ...domestic });
        expect(ret).toEqual([mapped]);
        expect(result.current.data).toEqual([mapped]);
        expect(dispatchMock).toHaveBeenCalledWith(setCourierResults([mapped]));
        expect(result.current.isLoading).toBe(false);
        expect(result.current.isInital).toBe(false);
        expect(result.current.isSubmmited).toBe(false);
        expect(trackEvent).toHaveBeenCalledWith('logistics_price_checked', {
            length: 10,
            breadth: 5,
            height: 3,
            weight: 2,
            orgin_city: 'Kochi',
            destination_city: 'Mumbai',
        });
    });

    it('domestic: failure returns [] and marks submitted', async () => {
        calculateRateMock.mockResolvedValue(false);
        const { result } = renderHook(() => useCalculateRateApi());
        let ret: any;
        await act(async () => {
            ret = await result.current.handleCalculateRate(domestic);
        });
        expect(ret).toEqual([]);
        expect(result.current.isSubmmited).toBe(true);
        expect(result.current.isLoading).toBe(false);
        expect(result.current.isInital).toBe(true);
        expect(trackEvent).not.toHaveBeenCalled();
        expect(dispatchMock).not.toHaveBeenCalledWith(expect.objectContaining({ type: setCourierResults.type }));
    });

    it('domestic: non-array deliveryCompanies is treated as failure', async () => {
        calculateRateMock.mockResolvedValue({ deliveryCompanies: null });
        const { result } = renderHook(() => useCalculateRateApi());
        let ret: any;
        await act(async () => {
            ret = await result.current.handleCalculateRate(domestic);
        });
        expect(ret).toEqual([]);
        expect(result.current.isSubmmited).toBe(true);
    });

    it('domestic: does not crash when Moengage has no track_event', async () => {
        vi.stubGlobal('Moengage', {});
        calculateRateMock.mockResolvedValue({ deliveryCompanies: [apiCompany] });
        const { result } = renderHook(() => useCalculateRateApi());
        let ret: any;
        await act(async () => {
            ret = await result.current.handleCalculateRate(domestic);
        });
        expect(ret).toEqual([mapped]);
    });

    it('international: dispatches destination country, calls intl API and maps couriers', async () => {
        calculateInternationalRateMock.mockResolvedValue({ deliveryCompanies: [apiCompany] });
        const { result } = renderHook(() => useCalculateRateApi());
        let ret: any;
        await act(async () => {
            ret = await result.current.handleCalculateInternationalRate(intl);
        });
        expect(dispatchMock).toHaveBeenCalledWith(
            updateShipmentDetails({
                weight: 2,
                length: 10,
                width: 5,
                height: 3,
                originPostCode: '682001',
                destinationCity: { countryCode: 'AE' },
            })
        );
        expect(calculateInternationalRateMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'agency',
            ...intl,
        });
        expect(calculateRateMock).not.toHaveBeenCalled();
        expect(ret).toEqual([mapped]);
        expect(dispatchMock).toHaveBeenCalledWith(setCourierResults([mapped]));
        expect(result.current.isInital).toBe(false);
    });

    it('international: failure returns [] and marks submitted', async () => {
        calculateInternationalRateMock.mockResolvedValue(false);
        const { result } = renderHook(() => useCalculateRateApi());
        let ret: any;
        await act(async () => {
            ret = await result.current.handleCalculateInternationalRate(intl);
        });
        expect(ret).toEqual([]);
        expect(result.current.isSubmmited).toBe(true);
        expect(result.current.isLoading).toBe(false);
    });

    it('hideAndResetWhileChange clears results and resets to initial', () => {
        store.state = buildState([mapped]);
        const { result } = renderHook(() => useCalculateRateApi());
        act(() => {
            result.current.hideAndResetWhileChange();
        });
        expect(result.current.data).toEqual([]);
        expect(result.current.isInital).toBe(true);
        expect(dispatchMock).toHaveBeenCalledWith(setCourierResults([]));
    });
});
