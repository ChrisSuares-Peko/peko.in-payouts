import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';

import {
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getPeopleApi,
    getVendorBusinessDetailApi,
    getVendorServiceDocumentsApi,
} from '../../apis';
import useTanApplicationData from '../../hooks/useTanApplicationData';
import { Service } from '../../types';
import { EMPTY_TAN_VALUES } from '../../utils/tanForm';

const mockNavigate = vi.fn();
const mockDispatch = vi.fn();
let mockLocationState: unknown = null;
let mockCompanyName = '';

vi.mock('react-router-dom', () => ({
    useParams: () => ({ serviceId: '30' }),
    useNavigate: () => mockNavigate,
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
    getPeopleApi: vi.fn(),
    getVendorBusinessDetailApi: vi.fn(),
    getVendorServiceDocumentsApi: vi.fn(),
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

const mockService: Service = {
    id: 30,
    serviceId: 300,
    name: 'TAN Registration',
    slug: 'tan-registration',
    accessKey: 'govt_tan',
    description: 'Register for TAN',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 1000,
    govtFee: 0,
};

const SERVICE_PATH = `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/30`;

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

const people = [{ label: 'John Doe', value: 'John Doe', peopleId: 'P-1' }];

describe('useTanApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(console, 'log').mockImplementation(() => {});
        mockLocationState = null;
        mockCompanyName = '';
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, gid: 'GID-1', engagementId: 'ENG-1' });
        (getGovtServicesListApi as Mock).mockResolvedValue([]);
        (getPeopleApi as Mock).mockResolvedValue(people);
        (getVendorBusinessDetailApi as Mock).mockResolvedValue(null);
        (getVendorServiceDocumentsApi as Mock).mockResolvedValue([]);
        mockStore(mockService);
    });

    describe('service resolution', () => {
        it('ignores a selected service from a different route', () => {
            mockStore({ ...mockService, id: 99 }, [mockService]);

            const { result } = renderHook(() => useTanApplicationData());

            expect(result.current.selectedService).toBeNull();
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        });

        it('fetches the services list and dispatches the match when not cached', async () => {
            mockStore(null);
            (getGovtServicesListApi as Mock).mockResolvedValue([mockService]);

            const { result } = renderHook(() => useTanApplicationData());

            expect(result.current.isFetchingService).toBe(true);
            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        });

        it('dispatches the fallback service from navigation state when there is no match', async () => {
            mockStore(null);
            const fallbackService = { ...mockService, name: 'Fallback' };
            mockLocationState = { fallbackService };

            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: fallbackService }));
            expect(result.current.hasCheckedDraft).toBe(false);
        });

        it('unblocks the skeleton when no service can be resolved', async () => {
            mockStore(null);

            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(mockDispatch).not.toHaveBeenCalled();
        });
    });

    describe('draft', () => {
        it('redirects to the service page when the draft has no gid', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, gid: null });

            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(mockNavigate).toHaveBeenCalledWith(SERVICE_PATH);
            expect(getPeopleApi).not.toHaveBeenCalled();
        });

        it('redirects when there is no draft at all', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(null);

            renderHook(() => useTanApplicationData());

            await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith(SERVICE_PATH));
        });

        it('passes the row id from navigation state', async () => {
            mockLocationState = { applicationRowId: 12 };

            renderHook(() => useTanApplicationData());

            await waitFor(() =>
                expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_tan', 12)
            );
        });

        it('loads ids and people for a fresh draft and stays on the first step', async () => {
            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.applicationRowId).toBe(7);
            expect(result.current.engagementId).toBe('ENG-1');
            expect(result.current.vendorGid).toBe('GID-1');
            expect(result.current.vendorApplicationId).toBeNull();
            expect(result.current.currentStep).toBe(0);
            expect(result.current.initialValues).toEqual(EMPTY_TAN_VALUES);
            expect(getPeopleApi).toHaveBeenCalledWith(1, 'corporate', 'GID-1');
            expect(result.current.apiPeople).toEqual(people);
            expect(result.current.isLoadingPeople).toBe(false);
            expect(getVendorBusinessDetailApi).not.toHaveBeenCalled();
        });

        it('keeps the people list empty when the API returns none', async () => {
            (getPeopleApi as Mock).mockResolvedValue([]);

            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.apiPeople).toEqual([]);
        });

        it('merges the saved form and jumps to the last step when no step was saved', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                gid: 'GID-1',
                formData: { tanForm: { salutation: 'Dr.', authorizedPerson: 'Jane' } },
            });

            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.initialValues).toEqual({ salutation: 'Dr.', authorizedPerson: 'Jane', dscAvailable: 'Yes' });
            expect(result.current.currentStep).toBe(2);
        });

        it.each([
            [1, 1],
            [-3, 0],
            [9, 2],
        ])('clamps a saved step of %s to %s', async (saved, expected) => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                gid: 'GID-1',
                formData: { currentStep: saved },
            });

            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.currentStep).toBe(expected));
        });

        it('ignores a non-numeric saved step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                gid: 'GID-1',
                formData: { currentStep: '2' },
            });

            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(0);
        });

        it('restores the saved business context', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                gid: 'GID-1',
                formData: { businessContext: { businessName: 'Saved Co', entityType: 'Trust', address: 'Addr' } },
            });

            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.businessContext).toEqual({ businessName: 'Saved Co', entityType: 'Trust', address: 'Addr' });
        });

        it('falls back to the saved profile for the entity type and business name', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                gid: 'GID-1',
                formData: { profile: { entityType: 'HUF', legalBusinessName: 'Profile Co' } },
            });

            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.businessContext).toEqual({ businessName: 'Profile Co', entityType: 'HUF', address: '' });
        });

        it('overrides the context with the vendor business detail when there is an application number', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                gid: 'GID-1',
                applicationNumber: 'APP-1',
                formData: { businessContext: { businessName: 'Saved Co', entityType: 'Trust', address: 'Old' } },
            });
            (getVendorBusinessDetailApi as Mock).mockResolvedValue({
                business: {
                    business_name: 'Vendor Co',
                    constitution: 'Partnership',
                    address_line1: '12 MG Road',
                    address_line2: '',
                    city: 'Bengaluru',
                    state: 'Karnataka',
                    pincode: 560001,
                },
            });

            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', 'APP-1');
            expect(result.current.vendorApplicationId).toBe('APP-1');
            expect(result.current.businessContext).toEqual({
                businessName: 'Vendor Co',
                entityType: 'Partnership',
                address: '12 MG Road, Bengaluru, Karnataka, 560001',
            });
        });

        it('keeps the saved context fields the vendor detail leaves empty', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                gid: 'GID-1',
                applicationNumber: 'APP-1',
                formData: { businessContext: { businessName: 'Saved Co', entityType: 'Trust', address: 'Old' } },
            });
            (getVendorBusinessDetailApi as Mock).mockResolvedValue({ business: {} });

            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.businessContext).toEqual({ businessName: 'Saved Co', entityType: 'Trust', address: 'Old' });
        });
    });

    it('prefills the business name from the company name when none is known', async () => {
        mockCompanyName = 'Profile Company';

        const { result } = renderHook(() => useTanApplicationData());

        await waitFor(() => expect(result.current.businessContext.businessName).toBe('Profile Company'));
    });

    describe('vendor documents', () => {
        it('does not fetch documents on the first step', async () => {
            const { result } = renderHook(() => useTanApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(getVendorServiceDocumentsApi).not.toHaveBeenCalled();
        });

        it('fetches documents for the service on the documents step', async () => {
            const docs = [{ doc_name: 'Partnership Deed', document_Nid: 1 }];
            (getVendorServiceDocumentsApi as Mock).mockResolvedValue(docs);
            const { result } = renderHook(() => useTanApplicationData());
            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));

            act(() => result.current.setCurrentStep(1));

            await waitFor(() => expect(result.current.vendorDocuments).toEqual(docs));
            expect(getVendorServiceDocumentsApi).toHaveBeenCalledWith(1, 'corporate', 300);
            expect(result.current.isLoadingVendorDocuments).toBe(false);
        });
    });

    it('goBack navigates to the service page', () => {
        const { result } = renderHook(() => useTanApplicationData());

        act(() => result.current.goBack());

        expect(mockNavigate).toHaveBeenCalledWith(SERVICE_PATH);
    });
});
