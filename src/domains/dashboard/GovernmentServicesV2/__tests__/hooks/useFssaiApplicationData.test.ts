import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessesApi,
    getVendorServiceDocumentsApi,
} from '../../apis';
import {
    getFssaiDistrictsApi,
    getFssaiKindOfBusinessApi,
    getFssaiStatesApi,
    getFssaiSubdivisionsApi,
    getFssaiVillagesApi,
    searchFssaiFoodProductsApi,
} from '../../apis/fssai';
import useFssaiApplicationData from '../../hooks/useFssaiApplicationData';
import { Service } from '../../types';
import { EMPTY_FSSAI_VALUES, KIND_OF_BUSINESS_CATALOGUE } from '../../utils/fssaiForm';

const mockDispatch = vi.fn();
const mockLoadDirectors = vi.fn();
const mockDirectorsState = {
    directors: [],
    isLoadingDirectors: false,
    isSavingDirector: false,
    loadDirectors: mockLoadDirectors,
    addDirector: vi.fn(),
};
let mockLocationState: unknown = null;
let mockCompanyName = '';

vi.mock('react-router-dom', () => ({
    useParams: () => ({ serviceId: '12' }),
    useNavigate: () => vi.fn(),
    useLocation: () => ({ state: mockLocationState }),
}));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
    useAppSelector: vi.fn(),
}));

vi.mock('@domains/dashboard/profile/hooks/useCompanyNameFallback', () => ({
    useCompanyNameFallback: () => ({ name: mockCompanyName }),
}));

vi.mock('../../apis', () => ({
    getGovernmentServiceApplicationApi: vi.fn(),
    getGovtServicesListApi: vi.fn(),
    getVendorBusinessesApi: vi.fn(),
    getVendorServiceDocumentsApi: vi.fn(),
}));

vi.mock('../../apis/fssai', () => ({
    getFssaiDistrictsApi: vi.fn(),
    getFssaiKindOfBusinessApi: vi.fn(),
    getFssaiStatesApi: vi.fn(),
    getFssaiSubdivisionsApi: vi.fn(),
    getFssaiVillagesApi: vi.fn(),
    searchFssaiFoodProductsApi: vi.fn(),
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

vi.mock('../../hooks/useVendorDirectors', () => ({
    default: () => mockDirectorsState,
}));

const mockService: Service = {
    id: 12,
    serviceId: 152,
    name: 'FSSAI Registration',
    slug: 'fssai-registration',
    accessKey: 'govt_fssai',
    description: 'Register for FSSAI',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 1000,
    govtFee: 0,
};

const mockStore = (selectedService: Service | null, servicesList: Service[] = []) => {
    (useAppSelector as Mock).mockImplementation((selector) =>
        selector({
            reducer: {
                auth: { role: 'corporate', id: 1 },
                governmentServices: { selectedService, servicesList },
            },
        })
    );
};

const businesses = [
    { application_id: 500, business_name: 'Acme Foods' },
    { application_id: 501, business_name: 'Beta Bakes' },
];

describe('useFssaiApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocationState = null;
        mockCompanyName = '';
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, gid: 'GID-1', engagementId: 'ENG-1' });
        (getGovtServicesListApi as Mock).mockResolvedValue([]);
        (getVendorBusinessesApi as Mock).mockResolvedValue(businesses);
        (getVendorServiceDocumentsApi as Mock).mockResolvedValue([]);
        (getFssaiKindOfBusinessApi as Mock).mockResolvedValue([]);
        (getFssaiStatesApi as Mock).mockResolvedValue([{ id: 'S1', name: 'Kerala' }]);
        (getFssaiDistrictsApi as Mock).mockResolvedValue([{ id: 'D1', name: 'Ernakulam' }]);
        (getFssaiSubdivisionsApi as Mock).mockResolvedValue([{ id: 'SD1', name: 'Kochi' }]);
        (getFssaiVillagesApi as Mock).mockResolvedValue([{ id: 'V1', name: 'Edappally' }]);
        (searchFssaiFoodProductsApi as Mock).mockResolvedValue([]);
        mockStore(mockService);
    });

    describe('service resolution', () => {
        it('dispatches the cached service when the selected one is for another route', () => {
            mockStore({ ...mockService, id: 99 }, [mockService]);

            const { result } = renderHook(() => useFssaiApplicationData());

            expect(result.current.selectedService).toBeNull();
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        });

        it('fetches the list and falls back to the navigation-state service when nothing matches', async () => {
            mockStore(null);
            const fallbackService = { ...mockService, name: 'Fallback' };
            mockLocationState = { fallbackService };

            const { result } = renderHook(() => useFssaiApplicationData());

            expect(result.current.isFetchingService).toBe(true);
            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: fallbackService }));
        });
    });

    describe('kind of business catalogue', () => {
        it('starts from the static catalogue and keeps it when the live list is empty', async () => {
            const { result } = renderHook(() => useFssaiApplicationData());

            expect(result.current.kindOfBusinessRows).toBe(KIND_OF_BUSINESS_CATALOGUE);
            await waitFor(() => expect(result.current.isLoadingKindOfBusiness).toBe(false));
            expect(getFssaiKindOfBusinessApi).toHaveBeenCalledWith(1, 'corporate', '12');
            expect(result.current.kindOfBusinessRows).toBe(KIND_OF_BUSINESS_CATALOGUE);
        });

        it('replaces the catalogue with the live list when it has rows', async () => {
            const live = [{ id: 'k1', type: 'Manufacturing', category: 'Live', tier: 't' }];
            (getFssaiKindOfBusinessApi as Mock).mockResolvedValue(live);

            const { result } = renderHook(() => useFssaiApplicationData());

            await waitFor(() => expect(result.current.kindOfBusinessRows).toEqual(live));
        });
    });

    describe('draft', () => {
        it('loads a fresh draft for the navigation row id', async () => {
            mockLocationState = { applicationRowId: 55 };

            const { result } = renderHook(() => useFssaiApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_fssai', 55);
            expect(result.current.applicationRowId).toBe(7);
            expect(result.current.gid).toBe('GID-1');
            expect(result.current.engagementId).toBe('ENG-1');
            expect(result.current.initialValues).toEqual(EMPTY_FSSAI_VALUES);
            expect(result.current.currentStep).toBe(0);
        });

        it('restores saved values but drops saved food product ids', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: { fssaiForm: { filingMethod: 'Tatkal', foodProductIds: ['F-1'] }, currentStep: 1 },
            });

            const { result } = renderHook(() => useFssaiApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.initialValues.filingMethod).toBe('Tatkal');
            expect(result.current.initialValues.foodProductIds).toEqual([]);
            expect(result.current.currentStep).toBe(1);
        });

        it.each([
            [{ fssaiForm: {}, currentStep: 10 }, 3],
            [{ currentStep: -1 }, 0],
            [{ fssaiForm: { pan: 'X' } }, 3],
        ])('clamps or derives the step from %o', async (formData, expected) => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData });

            const { result } = renderHook(() => useFssaiApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(expected);
        });

        it('reloads each saved location level on resume', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: { fssaiForm: { stateId: 'S1', districtId: 'D1', subDivisionId: 'SD1' }, currentStep: 1 },
            });

            const { result } = renderHook(() => useFssaiApplicationData());

            await waitFor(() => expect(result.current.villageOptions).toHaveLength(1));
            expect(getFssaiDistrictsApi).toHaveBeenCalledWith(1, 'corporate', 'S1');
            expect(getFssaiSubdivisionsApi).toHaveBeenCalledWith(1, 'corporate', 'D1');
            expect(getFssaiVillagesApi).toHaveBeenCalledWith(1, 'corporate', 'SD1');
        });
    });

    describe('businesses', () => {
        it('lists businesses for the draft gid', async () => {
            const { result } = renderHook(() => useFssaiApplicationData());

            await waitFor(() => expect(result.current.isLoadingBusinesses).toBe(false));
            expect(getVendorBusinessesApi).toHaveBeenCalledWith(1, 'corporate', 'GID-1');
            expect(result.current.businesses).toEqual(businesses);
            expect(mockLoadDirectors).not.toHaveBeenCalled();
        });

        it('re-derives the picked business name and loads its directors on resume', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                gid: 'GID-1',
                formData: { fssaiForm: { businessApplicationId: '501' }, currentStep: 0 },
            });

            const { result } = renderHook(() => useFssaiApplicationData());

            await waitFor(() => expect(result.current.businessName).toBe('Beta Bakes'));
            expect(mockLoadDirectors).toHaveBeenCalledWith(501);
        });

        it('falls back to the company name until a business is picked', async () => {
            mockCompanyName = 'Fallback Co';

            const { result } = renderHook(() => useFssaiApplicationData());

            await waitFor(() => expect(result.current.businessName).toBe('Fallback Co'));
        });
    });

    describe('location cascade', () => {
        it('loads states up front', async () => {
            const { result } = renderHook(() => useFssaiApplicationData());

            await waitFor(() => expect(result.current.isLoadingStates).toBe(false));
            expect(result.current.stateOptions).toEqual([{ id: 'S1', name: 'Kerala' }]);
        });

        it('loads each level on demand and clears it for an empty parent', async () => {
            const { result } = renderHook(() => useFssaiApplicationData());

            act(() => result.current.loadDistricts('S1'));
            await waitFor(() => expect(result.current.districtOptions).toHaveLength(1));
            act(() => result.current.loadSubDivisions('D1'));
            await waitFor(() => expect(result.current.subDivisionOptions).toHaveLength(1));
            act(() => result.current.loadVillages('SD1'));
            await waitFor(() => expect(result.current.villageOptions).toHaveLength(1));

            act(() => {
                result.current.loadDistricts('');
                result.current.loadSubDivisions('');
                result.current.loadVillages('');
            });

            expect(result.current.districtOptions).toEqual([]);
            expect(result.current.subDivisionOptions).toEqual([]);
            expect(result.current.villageOptions).toEqual([]);
            expect(getFssaiDistrictsApi).toHaveBeenCalledTimes(1);
        });
    });

    it('searches food products against the route service id', async () => {
        const products = [{ id: 'F-1', name: 'Milk' }];
        (searchFssaiFoodProductsApi as Mock).mockResolvedValue(products);
        const { result } = renderHook(() => useFssaiApplicationData());

        act(() => result.current.searchFoodProducts('milk'));

        await waitFor(() => expect(result.current.foodProductSearchResults).toEqual(products));
        expect(searchFssaiFoodProductsApi).toHaveBeenCalledWith(1, 'corporate', 'milk', '12');
        expect(result.current.isFoodSearching).toBe(false);
    });

    it('fetches the vendor document checklist for the service', async () => {
        const docs = [{ doc_name: 'Utility Bill', document_Nid: 1 }];
        (getVendorServiceDocumentsApi as Mock).mockResolvedValue(docs);

        const { result } = renderHook(() => useFssaiApplicationData());

        await waitFor(() => expect(result.current.vendorDocuments).toEqual(docs));
        expect(getVendorServiceDocumentsApi).toHaveBeenCalledWith(1, 'corporate', 152);
    });
});
