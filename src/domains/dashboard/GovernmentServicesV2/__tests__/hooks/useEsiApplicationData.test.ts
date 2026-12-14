import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessDetailApi,
    getVendorServiceDocumentsApi,
} from '../../apis';
import { getEsiBusinessActivitiesApi } from '../../apis/esi';
import useEsiApplicationData from '../../hooks/useEsiApplicationData';
import { Service } from '../../types';
import { EMPTY_ESI_VALUES } from '../../utils/esiForm';

const mockDispatch = vi.fn();
let mockLocationState: unknown = null;

vi.mock('react-router-dom', () => ({
    useParams: () => ({ serviceId: '40' }),
    useNavigate: () => vi.fn(),
    useLocation: () => ({ state: mockLocationState }),
}));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
    useAppSelector: vi.fn(),
}));

vi.mock('@domains/dashboard/profile/hooks/useCompanyNameFallback', () => ({
    useCompanyNameFallback: () => ({ name: 'Acme Pvt Ltd' }),
}));

vi.mock('../../apis', () => ({
    getGovernmentServiceApplicationApi: vi.fn(),
    getGovtServicesListApi: vi.fn(),
    getVendorBusinessDetailApi: vi.fn(),
    getVendorServiceDocumentsApi: vi.fn(),
}));

vi.mock('../../apis/esi', () => ({
    getEsiBusinessActivitiesApi: vi.fn(),
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

const mockService: Service = {
    id: 40,
    serviceId: 400,
    name: 'ESI Registration',
    slug: 'esi-registration',
    accessKey: 'govt_esi',
    description: 'Register for ESI',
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

const activities = [{ code: '0111', label: 'Growing of cereals' }];

describe('useEsiApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocationState = null;
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, applicationNumber: 'APP-1', engagementId: 'ENG-1' });
        (getGovtServicesListApi as Mock).mockResolvedValue([]);
        (getVendorBusinessDetailApi as Mock).mockResolvedValue(null);
        (getVendorServiceDocumentsApi as Mock).mockResolvedValue([]);
        (getEsiBusinessActivitiesApi as Mock).mockResolvedValue(activities);
        mockStore(mockService);
    });

    describe('service resolution', () => {
        it('dispatches the cached service when the selected one is for another route', () => {
            mockStore({ ...mockService, id: 99 }, [mockService]);

            const { result } = renderHook(() => useEsiApplicationData());

            expect(result.current.selectedService).toBeNull();
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
            expect(getGovtServicesListApi).not.toHaveBeenCalled();
        });

        it('fetches the services list and dispatches the match when not cached', async () => {
            mockStore(null);
            (getGovtServicesListApi as Mock).mockResolvedValue([mockService]);

            const { result } = renderHook(() => useEsiApplicationData());

            expect(result.current.isFetchingService).toBe(true);
            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        });

        it('falls back to the navigation-state service when the list has no match', async () => {
            mockStore(null);
            const fallbackService = { ...mockService, name: 'Fallback' };
            mockLocationState = { fallbackService };

            const { result } = renderHook(() => useEsiApplicationData());

            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: fallbackService }));
        });
    });

    describe('draft', () => {
        it('loads the draft for the navigation row id', async () => {
            mockLocationState = { applicationRowId: 55 };

            const { result } = renderHook(() => useEsiApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_esi', 55);
            expect(result.current.applicationRowId).toBe(7);
            expect(result.current.engagementId).toBe('ENG-1');
            expect(result.current.currentStep).toBe(0);
            expect(result.current.initialValues).toEqual(EMPTY_ESI_VALUES);
        });

        it('restores saved values and clamps the saved step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: { esiForm: { totalEmployeeCount: '12' }, currentStep: 9 },
            });

            const { result } = renderHook(() => useEsiApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.initialValues.totalEmployeeCount).toBe('12');
            expect(result.current.currentStep).toBe(2);
        });

        it('clamps a negative saved step to the first step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { currentStep: -3 } });

            const { result } = renderHook(() => useEsiApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(0);
        });

        it('jumps to the last step when a saved form has no step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { esiForm: { natureOfBusiness: 'X' } } });

            const { result } = renderHook(() => useEsiApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(2);
        });

        it('treats a missing draft as a fresh application', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(null);

            const { result } = renderHook(() => useEsiApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.applicationRowId).toBeNull();
            expect(getVendorBusinessDetailApi).not.toHaveBeenCalled();
        });
    });

    describe('business detail', () => {
        it('loads the activity list and blanks businessActivities for list entity types', async () => {
            (getVendorBusinessDetailApi as Mock).mockResolvedValue({
                business: { constitution: 'Private Limited Company', activity: 'Retail', description: 'Shoes' },
            });

            const { result } = renderHook(() => useEsiApplicationData());

            await waitFor(() => expect(result.current.entityType).toBe('Private Limited Company'));
            expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', 'APP-1');
            await waitFor(() => expect(result.current.businessActivityOptions).toEqual(activities));
            expect(result.current.isLoadingBusinessActivities).toBe(false);
            expect(result.current.initialValues.businessActivities).toBe('');
            expect(result.current.initialValues.natureOfBusiness).toBe('Shoes');
        });

        it('prefills businessActivities from the profile for other entity types', async () => {
            (getVendorBusinessDetailApi as Mock).mockResolvedValue({
                business: { constitution: 'Proprietorship', activity: 'Retail', description: 'Shoes' },
            });

            const { result } = renderHook(() => useEsiApplicationData());

            await waitFor(() => expect(result.current.initialValues.businessActivities).toBe('Retail'));
            expect(getEsiBusinessActivitiesApi).not.toHaveBeenCalled();
            expect(result.current.businessActivityOptions).toEqual([]);
        });

        it('keeps saved draft values over the business profile', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                applicationNumber: 'APP-1',
                formData: { esiForm: { natureOfBusiness: 'Saved', businessActivities: 'Saved activity' }, currentStep: 0 },
            });
            (getVendorBusinessDetailApi as Mock).mockResolvedValue({
                business: { constitution: 'Proprietorship', activity: 'Retail', description: 'Shoes' },
            });

            const { result } = renderHook(() => useEsiApplicationData());

            await waitFor(() => expect(result.current.entityType).toBe('Proprietorship'));
            expect(result.current.initialValues.natureOfBusiness).toBe('Saved');
            expect(result.current.initialValues.businessActivities).toBe('Saved activity');
        });

        it('ignores an empty business detail response', async () => {
            (getVendorBusinessDetailApi as Mock).mockResolvedValue({ business: null });

            const { result } = renderHook(() => useEsiApplicationData());

            await waitFor(() => expect(getVendorBusinessDetailApi).toHaveBeenCalled());
            expect(result.current.entityType).toBe('');
        });
    });

    it('fetches the vendor document checklist for the service', async () => {
        const docs = [{ doc_name: 'Trust Deed', document_Nid: 1 }];
        (getVendorServiceDocumentsApi as Mock).mockResolvedValue(docs);

        const { result } = renderHook(() => useEsiApplicationData());

        await waitFor(() => expect(result.current.vendorDocuments).toEqual(docs));
        expect(getVendorServiceDocumentsApi).toHaveBeenCalledWith(1, 'corporate', 400);
        expect(result.current.isLoadingVendorDocuments).toBe(false);
        expect(result.current.businessName).toBe('Acme Pvt Ltd');
    });
});
