import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessDetailApi,
    getVendorServiceDocumentsApi,
} from '../../apis';
import usePtApplicationData from '../../hooks/usePtApplicationData';
import { Service } from '../../types';
import { EMPTY_PT_VALUES } from '../../utils/ptForm';

const mockDispatch = vi.fn();
const mockSetDirectors = vi.fn();
const mockAddDirector = vi.fn();
const mockDirectorsState = { directors: [], isSavingDirector: false, addDirector: mockAddDirector, setDirectors: mockSetDirectors };
let mockLocationState: unknown = null;

vi.mock('react-router-dom', () => ({
    useParams: () => ({ serviceId: '2' }),
    useNavigate: () => vi.fn(),
    useLocation: () => ({ state: mockLocationState }),
}));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
    useAppSelector: vi.fn(),
}));

vi.mock('../../apis', () => ({
    getGovernmentServiceApplicationApi: vi.fn(),
    getGovtServicesListApi: vi.fn(),
    getVendorBusinessDetailApi: vi.fn(),
    getVendorServiceDocumentsApi: vi.fn(),
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

vi.mock('../../hooks/useVendorDirectors', () => ({
    default: () => mockDirectorsState,
}));

const mockService: Service = {
    id: 2,
    serviceId: 31,
    name: 'Professional Tax Registration',
    slug: 'pt-registration',
    accessKey: 'govt_pt',
    description: 'Register for PT',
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

const business = { application_id: 500, gid: 9, constitution: 'Partnership', district: 'Chennai' };
const directors = [{ people_id: 'P-1', first_name: 'John' }];

describe('usePtApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocationState = null;
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, engagementId: 'ENG-1' });
        (getGovtServicesListApi as Mock).mockResolvedValue([]);
        (getVendorBusinessDetailApi as Mock).mockResolvedValue({ business, directors });
        (getVendorServiceDocumentsApi as Mock).mockResolvedValue([]);
        mockStore(mockService);
    });

    describe('service resolution', () => {
        it('prefers the navigation-state fallback over the cached list', () => {
            mockStore(null, [mockService]);
            const fallbackService = { ...mockService, name: 'Fallback' };
            mockLocationState = { fallbackService };

            renderHook(() => usePtApplicationData());

            expect(mockDispatch).toHaveBeenCalledTimes(1);
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: fallbackService }));
        });

        it('dispatches the cached service when there is no fallback', () => {
            mockStore(null, [mockService]);

            renderHook(() => usePtApplicationData());

            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
            expect(getGovtServicesListApi).not.toHaveBeenCalled();
        });

        it('fetches the services list when nothing is cached', async () => {
            mockStore(null);
            (getGovtServicesListApi as Mock).mockResolvedValue([mockService]);

            const { result } = renderHook(() => usePtApplicationData());

            expect(result.current.isFetchingService).toBe(true);
            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        });

        it('dispatches nothing when the fetched list has no match', async () => {
            mockStore(null);

            const { result } = renderHook(() => usePtApplicationData());

            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).not.toHaveBeenCalled();
        });
    });

    describe('draft', () => {
        it('loads a fresh draft without a business', async () => {
            mockLocationState = { applicationRowId: 55 };

            const { result } = renderHook(() => usePtApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_pt', 55);
            expect(result.current.applicationRowId).toBe(7);
            expect(result.current.engagementId).toBe('ENG-1');
            expect(result.current.initialValues).toEqual(EMPTY_PT_VALUES);
            expect(result.current.currentStep).toBe(0);
            expect(getVendorBusinessDetailApi).not.toHaveBeenCalled();
        });

        it('restores saved values and clamps the saved step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: { ptForm: { certificateType: 'ptrc' }, currentStep: 5 },
            });

            const { result } = renderHook(() => usePtApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.initialValues.certificateType).toBe('ptrc');
            expect(result.current.currentStep).toBe(2);
        });

        it('jumps to the last step when a saved form has no step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { ptForm: { salutation: 'Mr.' } } });

            const { result } = renderHook(() => usePtApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(2);
        });
    });

    describe('linked business', () => {
        it('loads the business and seeds directors from the vendor application id', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { vendor: { applicationId: 500 } } });

            const { result } = renderHook(() => usePtApplicationData());

            await waitFor(() => expect(result.current.vendorBusiness).toEqual(business));
            expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', 500);
            expect(mockSetDirectors).toHaveBeenCalledWith(directors);
            expect(result.current.isFetchingBusiness).toBe(false);
            expect(result.current.isChennai).toBe(true);
        });

        it('is not Chennai for another district', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { vendor: { applicationId: 500 } } });
            (getVendorBusinessDetailApi as Mock).mockResolvedValue({ business: { ...business, district: 'Madurai' }, directors });

            const { result } = renderHook(() => usePtApplicationData());

            await waitFor(() => expect(result.current.vendorBusiness).not.toBeNull());
            expect(result.current.isChennai).toBe(false);
        });

        it('clears business and directors when the lookup returns nothing', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { vendor: { applicationId: 500 } } });
            (getVendorBusinessDetailApi as Mock).mockResolvedValue(null);

            const { result } = renderHook(() => usePtApplicationData());

            await waitFor(() => expect(mockSetDirectors).toHaveBeenCalledWith([]));
            expect(result.current.vendorBusiness).toBeNull();
            expect(result.current.isChennai).toBe(false);
        });
    });

    it('fetches the full vendor document checklist for the service', async () => {
        const docs = [{ doc_name: 'Property Tax Receipt', document_Nid: 1 }];
        (getVendorServiceDocumentsApi as Mock).mockResolvedValue(docs);

        const { result } = renderHook(() => usePtApplicationData());

        await waitFor(() => expect(result.current.vendorDocuments).toEqual(docs));
        expect(getVendorServiceDocumentsApi).toHaveBeenCalledWith(1, 'corporate', 31);
        expect(result.current.isLoadingVendorDocuments).toBe(false);
    });
});
