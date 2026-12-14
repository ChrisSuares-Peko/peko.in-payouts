import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { getGovernmentServiceApplicationApi, getGovtServicesListApi, getVendorBusinessesApi } from '../../apis';
import useExpeditedApplicationData from '../../hooks/useExpeditedApplicationData';
import { Service } from '../../types';
import { EMPTY_EXPEDITED_VALUES } from '../../utils/expeditedTrademarkForm';

const mockNavigate = vi.fn();
const mockDispatch = vi.fn();
let mockLocationState: unknown = null;

vi.mock('react-router-dom', () => ({
    useParams: () => ({ serviceId: '30' }),
    useNavigate: () => mockNavigate,
    useLocation: () => ({ state: mockLocationState }),
}));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
    useAppSelector: vi.fn(),
}));

vi.mock('../../apis', () => ({
    getGovernmentServiceApplicationApi: vi.fn(),
    getGovtServicesListApi: vi.fn(),
    getVendorBusinessesApi: vi.fn(),
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

const mockService: Service = {
    id: 30,
    serviceId: 300,
    name: 'Expedited Trademark Registration',
    slug: 'expedited-trademark-registration',
    accessKey: 'govt_expedited_trademark',
    description: 'Expedite your trademark examination',
    category: 'Trademark',
    tab: 'Mandatory',
    duration: '3 days',
    price: 8000,
    govtFee: 0,
};

const businesses = [
    { application_id: 555, business_name: 'Peko Pvt Ltd', constitution: 'Private Limited' },
    { application_id: 'APP-2', business_name: 'Jane Doe', constitution: 'Proprietorship' },
];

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

describe('useExpeditedApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocationState = null;
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(null);
        (getGovtServicesListApi as Mock).mockResolvedValue([]);
        (getVendorBusinessesApi as Mock).mockResolvedValue(businesses);
        mockStore(mockService);
    });

    it('exposes user details, navigate and the selected service', async () => {
        const { result } = renderHook(() => useExpeditedApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.userId).toBe(1);
        expect(result.current.role).toBe('corporate');
        expect(result.current.navigate).toBe(mockNavigate);
        expect(result.current.selectedService).toEqual(mockService);
    });

    it('dispatches the cached service when none is selected', () => {
        mockStore(null, [mockService]);

        renderHook(() => useExpeditedApplicationData());

        expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        expect(getGovtServicesListApi).not.toHaveBeenCalled();
    });

    it('fetches the services list when the service is not cached', async () => {
        mockStore(null);
        (getGovtServicesListApi as Mock).mockResolvedValue([mockService]);

        const { result } = renderHook(() => useExpeditedApplicationData());

        await waitFor(() => expect(result.current.isFetchingService).toBe(false));
        expect(getGovtServicesListApi).toHaveBeenCalledWith(1, 'corporate');
        expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
    });

    it('does not dispatch when the fetched list has no match', async () => {
        mockStore(null);
        (getGovtServicesListApi as Mock).mockResolvedValue([{ ...mockService, id: 1 }]);

        const { result } = renderHook(() => useExpeditedApplicationData());

        await waitFor(() => expect(result.current.isFetchingService).toBe(false));
        expect(mockDispatch).not.toHaveBeenCalled();
    });

    it('stops loading businesses without calling the API when there is no service', async () => {
        mockStore(null);

        const { result } = renderHook(() => useExpeditedApplicationData());

        await waitFor(() => expect(result.current.isLoadingBusinesses).toBe(false));
        expect(getVendorBusinessesApi).not.toHaveBeenCalled();
        expect(getGovernmentServiceApplicationApi).not.toHaveBeenCalled();
    });

    it('passes the application row id from navigation state to the draft lookup', async () => {
        mockLocationState = { applicationRowId: 9 };

        renderHook(() => useExpeditedApplicationData());

        await waitFor(() =>
            expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_expedited_trademark', 9)
        );
    });

    it('loads the vendor business list', async () => {
        const { result } = renderHook(() => useExpeditedApplicationData());

        expect(result.current.isLoadingBusinesses).toBe(true);
        await waitFor(() => expect(result.current.businesses).toEqual(businesses));
        expect(result.current.isLoadingBusinesses).toBe(false);
        expect(getVendorBusinessesApi).toHaveBeenCalledWith(1, 'corporate', null);
    });

    it('reloads businesses with the draft gid once the draft resolves', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, gid: 'GID-1' });

        renderHook(() => useExpeditedApplicationData());

        await waitFor(() => expect(getVendorBusinessesApi).toHaveBeenCalledWith(1, 'corporate', 'GID-1'));
    });

    it('stays on the first step with empty values when there is no draft', async () => {
        const { result } = renderHook(() => useExpeditedApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.currentStep).toBe(0);
        expect(result.current.initialValues).toEqual(EMPTY_EXPEDITED_VALUES);
        expect(result.current.engagementId).toBeNull();
        expect(result.current.applicationRowId).toBeNull();
    });

    it('resumes a draft at the saved step with the saved values', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
            id: 7,
            engagementId: 'ENG-1',
            formData: { currentStep: 1, expeditedForm: { applicationNumber: '1234567', brand: 'Peko' } },
        });

        const { result } = renderHook(() => useExpeditedApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.currentStep).toBe(1);
        expect(result.current.engagementId).toBe('ENG-1');
        expect(result.current.applicationRowId).toBe(7);
        expect(result.current.initialValues).toEqual({ ...EMPTY_EXPEDITED_VALUES, applicationNumber: '1234567', brand: 'Peko' });
    });

    it('clamps an out-of-range saved step to the last step', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { currentStep: 5 } });

        const { result } = renderHook(() => useExpeditedApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.currentStep).toBe(1);
    });

    it('lands on Review for older drafts saved without a step', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { expeditedForm: { brand: 'Peko' } } });

        const { result } = renderHook(() => useExpeditedApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.currentStep).toBe(1);
    });
});
