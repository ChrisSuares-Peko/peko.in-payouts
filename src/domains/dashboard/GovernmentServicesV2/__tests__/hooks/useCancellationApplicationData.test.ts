import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    addVendorDirectorApi,
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessDetailApi,
} from '../../apis';
import useCancellationApplicationData from '../../hooks/useCancellationApplicationData';
import { Service } from '../../types';
import { EMPTY_CANCELLATION_VALUES } from '../../utils/gstCancellationForm';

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
    getVendorBusinessDetailApi: vi.fn(),
    addVendorDirectorApi: vi.fn(),
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

const mockService: Service = {
    id: 30,
    serviceId: 126,
    name: 'GST Cancellation',
    slug: 'gst-cancellation',
    accessKey: 'govt_gst_cancellation',
    description: 'Cancel a GST registration',
    category: 'GST',
    tab: 'Mandatory',
    duration: '7 days',
    price: 2899,
    govtFee: 0,
};

const BUSINESS = { application_id: 555, gid: 9, business_name: 'Peko Pvt Ltd', constitution: 'Proprietorship' };
const DIRECTORS = [{ people_id: 'P1', first_name: 'John', last_name: 'Doe' }];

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

describe('useCancellationApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocationState = null;
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(null);
        (getGovtServicesListApi as Mock).mockResolvedValue([]);
        (getVendorBusinessDetailApi as Mock).mockResolvedValue({ business: BUSINESS, directors: DIRECTORS, shareholding: [] });
        (addVendorDirectorApi as Mock).mockResolvedValue({ peopleId: 'P2', message: 'ok' });
        mockStore(mockService);
    });

    it('exposes user details, navigate and empty defaults', async () => {
        const { result } = renderHook(() => useCancellationApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.userId).toBe(1);
        expect(result.current.role).toBe('corporate');
        expect(result.current.navigate).toBe(mockNavigate);
        expect(result.current.selectedService).toEqual(mockService);
        expect(result.current.currentStep).toBe(0);
        expect(result.current.initialValues).toEqual(EMPTY_CANCELLATION_VALUES);
        expect(result.current.engagementId).toBeNull();
        expect(result.current.applicationRowId).toBeNull();
        expect(result.current.vendorBusiness).toBeNull();
        expect(result.current.directors).toEqual([]);
        expect(result.current.isFetchingBusiness).toBe(false);
        expect(getVendorBusinessDetailApi).not.toHaveBeenCalled();
    });

    describe('service rehydration', () => {
        it('treats a selected service with a different id as not selected and dispatches the cached one', () => {
            mockStore({ ...mockService, id: 99 }, [mockService]);

            const { result } = renderHook(() => useCancellationApplicationData());

            expect(result.current.selectedService).toBeNull();
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
            expect(getGovtServicesListApi).not.toHaveBeenCalled();
            expect(getGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });

        it('fetches the services list when the service is not cached', async () => {
            mockStore(null);
            (getGovtServicesListApi as Mock).mockResolvedValue([{ ...mockService, id: 1 }, mockService]);

            const { result } = renderHook(() => useCancellationApplicationData());

            expect(result.current.isFetchingService).toBe(true);
            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(getGovtServicesListApi).toHaveBeenCalledWith(1, 'corporate');
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        });

        it('does not dispatch when the fetched list has no match', async () => {
            mockStore(null);
            (getGovtServicesListApi as Mock).mockResolvedValue([{ ...mockService, id: 1 }]);

            const { result } = renderHook(() => useCancellationApplicationData());

            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).not.toHaveBeenCalled();
            expect(result.current.hasCheckedDraft).toBe(false);
        });
    });

    describe('draft lookup', () => {
        it('passes the application row id from navigation state', async () => {
            mockLocationState = { applicationRowId: 7 };

            renderHook(() => useCancellationApplicationData());

            await waitFor(() =>
                expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_gst_cancellation', 7)
            );
        });

        it('passes null when there is no navigation state', async () => {
            renderHook(() => useCancellationApplicationData());

            await waitFor(() =>
                expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_gst_cancellation', null)
            );
        });

        it('skips the draft lookup when the service has no access key', async () => {
            mockStore({ ...mockService, accessKey: '' });

            const { result } = renderHook(() => useCancellationApplicationData());

            await new Promise((resolve) => {
                setTimeout(resolve, 20);
            });
            expect(getGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(result.current.hasCheckedDraft).toBe(false);
        });

        it('seeds the business id from the pre-payment vendor selection and loads the business', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                engagementId: 'ENG-1',
                formData: { vendor: { applicationId: 555 } },
            });

            const { result } = renderHook(() => useCancellationApplicationData());

            await waitFor(() => expect(result.current.vendorBusiness).toEqual(BUSINESS));
            expect(result.current.engagementId).toBe('ENG-1');
            expect(result.current.applicationRowId).toBe(7);
            expect(result.current.currentStep).toBe(0);
            expect(result.current.initialValues).toEqual({ ...EMPTY_CANCELLATION_VALUES, selectedVendorBusinessId: '555' });
            expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', 555);
            expect(result.current.directors).toEqual(DIRECTORS);
            expect(result.current.isFetchingBusiness).toBe(false);
        });

        it('flags the business fetch while it is in flight', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { vendor: { applicationId: 555 } } });
            (getVendorBusinessDetailApi as Mock).mockReturnValue(new Promise(() => {}));

            const { result } = renderHook(() => useCancellationApplicationData());

            await waitFor(() => expect(result.current.isFetchingBusiness).toBe(true));
            expect(result.current.hasCheckedDraft).toBe(true);
        });

        it('resumes a saved form at its step and loads the business from the saved id', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: {
                    currentStep: 1,
                    cancellationForm: { selectedVendorBusinessId: '777', gstin: '29ABCDE1234F1Z5' },
                    vendor: { applicationId: 555 },
                },
            });

            const { result } = renderHook(() => useCancellationApplicationData());

            await waitFor(() => expect(result.current.vendorBusiness).toEqual(BUSINESS));
            expect(result.current.currentStep).toBe(1);
            expect(result.current.initialValues).toEqual({
                ...EMPTY_CANCELLATION_VALUES,
                selectedVendorBusinessId: '777',
                gstin: '29ABCDE1234F1Z5',
            });
            expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', '777');
        });

        it('falls back to the vendor application id when the saved form has no business id', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: { currentStep: 0, cancellationForm: { gstin: 'X' }, vendor: { applicationId: 555 } },
            });

            const { result } = renderHook(() => useCancellationApplicationData());

            await waitFor(() => expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', 555));
            // Saved form wins over the vendor seed, so selectedVendorBusinessId stays empty.
            expect(result.current.initialValues.selectedVendorBusinessId).toBe('');
        });

        it('lands on Review for older drafts saved without a step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { cancellationForm: { gstin: 'X' } } });

            const { result } = renderHook(() => useCancellationApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(1);
            expect(getVendorBusinessDetailApi).not.toHaveBeenCalled();
        });

        it.each([
            [99, 1],
            [-3, 0],
        ])('clamps a saved step of %s to %s', async (savedStep, expected) => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { currentStep: savedStep } });

            const { result } = renderHook(() => useCancellationApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(expected);
        });

        it('clears business and directors when the business lookup fails', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { vendor: { applicationId: 555 } } });
            (getVendorBusinessDetailApi as Mock).mockResolvedValue(null);

            const { result } = renderHook(() => useCancellationApplicationData());

            await waitFor(() => expect(getVendorBusinessDetailApi).toHaveBeenCalled());
            await waitFor(() => expect(result.current.isFetchingBusiness).toBe(false));
            expect(result.current.vendorBusiness).toBeNull();
            expect(result.current.directors).toEqual([]);
        });
    });

    it('exposes addDirector from useVendorDirectors and reloads the list after saving', async () => {
        const { result } = renderHook(() => useCancellationApplicationData());
        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));

        let saved: unknown;
        await act(async () => {
            saved = await result.current.addDirector({ first_name: 'Jane' }, '9', 555);
        });

        expect(saved).toEqual({ peopleId: 'P2', message: 'ok' });
        expect(addVendorDirectorApi).toHaveBeenCalledWith(1, 'corporate', { first_name: 'Jane', gid: '9', application_id: 555 });
        expect(result.current.directors).toEqual(DIRECTORS);
        expect(result.current.isSavingDirector).toBe(false);
    });

    it('allows changing the current step', async () => {
        const { result } = renderHook(() => useCancellationApplicationData());
        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));

        act(() => result.current.setCurrentStep(1));

        expect(result.current.currentStep).toBe(1);
    });
});
