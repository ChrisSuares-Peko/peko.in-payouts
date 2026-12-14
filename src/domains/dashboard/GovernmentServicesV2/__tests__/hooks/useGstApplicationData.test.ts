import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';

import {
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessDetailApi,
} from '../../apis';
import useGstApplicationData from '../../hooks/useGstApplicationData';
import { Service } from '../../types';
import { EMPTY_GST_VALUES, GST_STEP_TITLES } from '../../utils/gstForm';

const mockNavigate = vi.fn();
const mockDispatch = vi.fn();
let mockLocationState: unknown = null;

vi.mock('react-router-dom', () => ({
    useParams: () => ({ serviceId: '10' }),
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
    getVendorBusinessDetailApi: vi.fn(),
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

const mockService: Service = {
    id: 10,
    serviceId: 79,
    name: 'GST Registration',
    slug: 'gst-registration',
    accessKey: 'govt_gst_registration',
    description: 'Register for GST',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 2000,
    govtFee: 'Free',
};

interface StoreState {
    selectedService: Service | null;
    servicesList: Service[];
}

const mockStore = ({ selectedService, servicesList }: StoreState) => {
    (useAppSelector as Mock).mockImplementation((selector) =>
        selector({
            reducer: {
                auth: { role: 'corporate', id: 1 },
                governmentServices: { selectedService, servicesList },
            },
        })
    );
};

const draft = (overrides: Record<string, unknown> = {}) => ({
    id: 7,
    gid: 'GID-1',
    applicationNumber: 'APP-555',
    engagementId: 'ENG-1',
    formData: {},
    ...overrides,
});

describe('useGstApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocationState = null;
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(null);
        (getVendorBusinessDetailApi as Mock).mockResolvedValue(null);
        mockStore({ selectedService: mockService, servicesList: [] });
    });

    it('dispatches the cached service when none is selected', () => {
        mockStore({ selectedService: null, servicesList: [mockService] });

        renderHook(() => useGstApplicationData());

        expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        expect(getGovtServicesListApi).not.toHaveBeenCalled();
    });

    it('fetches the services list when the service is not cached', async () => {
        mockStore({ selectedService: null, servicesList: [] });
        (getGovtServicesListApi as Mock).mockResolvedValue([mockService]);

        const { result } = renderHook(() => useGstApplicationData());

        expect(result.current.isFetchingService).toBe(true);
        await waitFor(() => expect(result.current.isFetchingService).toBe(false));
        expect(getGovtServicesListApi).toHaveBeenCalledWith(1, 'corporate');
        expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
    });

    it('does not dispatch when the fetched list has no matching service', async () => {
        mockStore({ selectedService: null, servicesList: [] });
        (getGovtServicesListApi as Mock).mockResolvedValue([{ ...mockService, id: 99 }]);

        const { result } = renderHook(() => useGstApplicationData());

        await waitFor(() => expect(result.current.isFetchingService).toBe(false));
        expect(mockDispatch).not.toHaveBeenCalled();
        expect(getGovernmentServiceApplicationApi).not.toHaveBeenCalled();
    });

    it('finishes loading with empty values when there is no draft', async () => {
        const { result } = renderHook(() => useGstApplicationData());

        expect(result.current.isLoadingBusiness).toBe(true);
        await waitFor(() => expect(result.current.isLoadingBusiness).toBe(false));
        expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_gst_registration', null);
        expect(getVendorBusinessDetailApi).not.toHaveBeenCalled();
        expect(result.current.initialValues).toEqual(EMPTY_GST_VALUES);
        expect(result.current.currentStep).toBe(0);
        expect(result.current.applicationNumber).toBeNull();
        expect(result.current.applicationRowId).toBeNull();
    });

    it('passes the router-state application row id to the draft lookup', async () => {
        mockLocationState = { applicationRowId: 33 };

        const { result } = renderHook(() => useGstApplicationData());

        await waitFor(() => expect(result.current.isLoadingBusiness).toBe(false));
        expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_gst_registration', 33);
    });

    it('overlays a saved form on empty values when the draft has no application number', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(
            draft({ applicationNumber: null, formData: { gstForm: { applicantType: 'Taxpayer' }, currentStep: 2 } })
        );

        const { result } = renderHook(() => useGstApplicationData());

        await waitFor(() => expect(result.current.isLoadingBusiness).toBe(false));
        expect(getVendorBusinessDetailApi).not.toHaveBeenCalled();
        expect(result.current.initialValues).toEqual({ ...EMPTY_GST_VALUES, applicantType: 'Taxpayer' });
        expect(result.current.currentStep).toBe(2);
        expect(result.current.gid).toBe('GID-1');
        expect(result.current.engagementId).toBe('ENG-1');
        expect(result.current.applicationRowId).toBe(7);
    });

    it('prefills from the vendor business and the profile snapshot', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(
            draft({ formData: { profile: { pan: 'PROFP1234F', email: 'p@x.com', phoneNumber: '9123456789' } } })
        );
        (getVendorBusinessDetailApi as Mock).mockResolvedValue({
            business: { constitution: 'Private Limited', business_name: 'Peko Pvt Ltd', pan: 'ABCDE1234F', cin: 'U123' },
        });

        const { result } = renderHook(() => useGstApplicationData());

        await waitFor(() => expect(result.current.isLoadingBusiness).toBe(false));
        expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', 'APP-555');
        expect(result.current.initialValues).toEqual({
            ...EMPTY_GST_VALUES,
            businessName: 'Peko Pvt Ltd',
            entityType: 'Private Limited',
            pan: 'ABCDE1234F',
            cin: 'U123',
            email: 'p@x.com',
            mobileNumber: '9123456789',
        });
        expect(result.current.applicationNumber).toBe('APP-555');
    });

    it('falls back to the trade name and profile PAN when the business lacks them', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(
            draft({ formData: { profile: { pan: 'PROFP1234F' } } })
        );
        (getVendorBusinessDetailApi as Mock).mockResolvedValue({ business: { trade_name: 'Peko Trade' } });

        const { result } = renderHook(() => useGstApplicationData());

        await waitFor(() => expect(result.current.isLoadingBusiness).toBe(false));
        expect(result.current.initialValues).toMatchObject({
            businessName: 'Peko Trade',
            pan: 'PROFP1234F',
            entityType: '',
            cin: '',
            email: '',
            mobileNumber: '',
        });
    });

    it('lets saved draft values win over the vendor business', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(
            draft({ formData: { gstForm: { businessName: 'Edited Name', pan: 'EDITD1234F' } } })
        );
        (getVendorBusinessDetailApi as Mock).mockResolvedValue({
            business: { business_name: 'Vendor Name', pan: 'ABCDE1234F' },
        });

        const { result } = renderHook(() => useGstApplicationData());

        await waitFor(() => expect(result.current.isLoadingBusiness).toBe(false));
        expect(result.current.initialValues.businessName).toBe('Edited Name');
        expect(result.current.initialValues.pan).toBe('EDITD1234F');
        // Older draft without a saved step lands on the last step.
        expect(result.current.currentStep).toBe(GST_STEP_TITLES.length - 1);
    });

    it('handles a null vendor business result', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(draft());

        const { result } = renderHook(() => useGstApplicationData());

        await waitFor(() => expect(result.current.isLoadingBusiness).toBe(false));
        expect(result.current.initialValues).toEqual(EMPTY_GST_VALUES);
        expect(result.current.currentStep).toBe(0);
    });

    it.each([
        [99, GST_STEP_TITLES.length - 1],
        [-3, 0],
    ])('clamps a saved step of %i to %i', async (savedStep, expected) => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(
            draft({ applicationNumber: null, formData: { currentStep: savedStep } })
        );

        const { result } = renderHook(() => useGstApplicationData());

        await waitFor(() => expect(result.current.isLoadingBusiness).toBe(false));
        expect(result.current.currentStep).toBe(expected);
    });

    it('exposes setCurrentStep and a goBack that returns to the service page', async () => {
        const { result } = renderHook(() => useGstApplicationData());
        await waitFor(() => expect(result.current.isLoadingBusiness).toBe(false));

        act(() => result.current.setCurrentStep(3));
        expect(result.current.currentStep).toBe(3);

        act(() => result.current.goBack());
        expect(mockNavigate).toHaveBeenCalledWith(
            `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/10`
        );
        expect(result.current.navigate).toBe(mockNavigate);
        expect(result.current.userId).toBe(1);
        expect(result.current.role).toBe('corporate');
        expect(result.current.lastLookedUpPincode.current).toBe('');
    });
});
