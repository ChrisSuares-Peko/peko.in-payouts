import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessDetailApi,
    searchHsnCodeApi,
} from '../../apis';
import useAmendmentApplicationData from '../../hooks/useAmendmentApplicationData';
import { Service } from '../../types';
import { EMPTY_AMENDMENT_VALUES } from '../../utils/gstAmendmentForm';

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
    searchHsnCodeApi: vi.fn(),
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

// Shared vendor-director hook is covered by its own tests — hoisted constants keep the
// returned references stable across renders.
const mockSetDirectors = vi.fn();
const mockAddDirector = vi.fn();
const mockDirectors = [{ people_id: 'P-1', first_name: 'John' }];
const mockVendorDirectorsValue = {
    directors: mockDirectors,
    isSavingDirector: false,
    addDirector: mockAddDirector,
    setDirectors: mockSetDirectors,
};
const mockUseVendorDirectors = vi.fn();

vi.mock('../../hooks/useVendorDirectors', () => ({
    default: (...args: unknown[]) => mockUseVendorDirectors(...args),
}));

const mockService: Service = {
    id: 30,
    serviceId: 300,
    name: 'GST Amendment',
    slug: 'gst-amendment',
    accessKey: 'govt_gst_amendment',
    description: 'Amend your GST registration',
    category: 'GST',
    tab: 'Mandatory',
    duration: '7 days',
    price: 2000,
    govtFee: 0,
};

const business = { application_id: 555, gid: 11, business_name: 'Peko Pvt Ltd', constitution: 'Private Limited Company' };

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

describe('useAmendmentApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocationState = null;
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        mockUseVendorDirectors.mockReturnValue(mockVendorDirectorsValue);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(null);
        (getGovtServicesListApi as Mock).mockResolvedValue([]);
        (getVendorBusinessDetailApi as Mock).mockResolvedValue({ business, directors: mockDirectors });
        (searchHsnCodeApi as Mock).mockResolvedValue([]);
        mockStore(mockService);
    });

    it('exposes user details, navigate and the vendor-director state', async () => {
        const { result } = renderHook(() => useAmendmentApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.userId).toBe(1);
        expect(result.current.role).toBe('corporate');
        expect(result.current.navigate).toBe(mockNavigate);
        expect(result.current.selectedService).toEqual(mockService);
        expect(result.current.directors).toBe(mockDirectors);
        expect(result.current.addDirector).toBe(mockAddDirector);
        expect(result.current.isSavingDirector).toBe(false);
        expect(mockUseVendorDirectors).toHaveBeenCalledWith(1, 'corporate');
    });

    describe('service rehydration', () => {
        it('treats a selected service with a different id as not selected and dispatches the cached one', () => {
            mockStore({ ...mockService, id: 99 }, [mockService]);

            const { result } = renderHook(() => useAmendmentApplicationData());

            expect(result.current.selectedService).toBeNull();
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
            expect(getGovtServicesListApi).not.toHaveBeenCalled();
            expect(getGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });

        it('fetches the services list when the service is not cached', async () => {
            mockStore(null);
            (getGovtServicesListApi as Mock).mockResolvedValue([{ ...mockService, id: 1 }, mockService]);

            const { result } = renderHook(() => useAmendmentApplicationData());

            expect(result.current.isFetchingService).toBe(true);
            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(getGovtServicesListApi).toHaveBeenCalledWith(1, 'corporate');
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        });

        it('does not dispatch when the fetched list has no match', async () => {
            mockStore(null);
            (getGovtServicesListApi as Mock).mockResolvedValue([{ ...mockService, id: 1 }]);

            const { result } = renderHook(() => useAmendmentApplicationData());

            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).not.toHaveBeenCalled();
            expect(result.current.hasCheckedDraft).toBe(false);
        });
    });

    describe('draft', () => {
        it('passes the application row id from navigation state to the draft lookup', async () => {
            mockLocationState = { applicationRowId: 7 };

            renderHook(() => useAmendmentApplicationData());

            await waitFor(() =>
                expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_gst_amendment', 7)
            );
        });

        it('passes null as the row id when there is no navigation state', async () => {
            renderHook(() => useAmendmentApplicationData());

            await waitFor(() =>
                expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_gst_amendment', null)
            );
        });

        it('skips the draft lookup when the service has no access key', async () => {
            mockStore({ ...mockService, accessKey: '' });

            const { result } = renderHook(() => useAmendmentApplicationData());

            await act(async () => {
                await Promise.resolve();
            });
            expect(getGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(result.current.hasCheckedDraft).toBe(false);
        });

        it('stays on the first step with empty values and no business fetch when there is no draft', async () => {
            const { result } = renderHook(() => useAmendmentApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(0);
            expect(result.current.initialValues).toEqual(EMPTY_AMENDMENT_VALUES);
            expect(result.current.engagementId).toBeNull();
            expect(result.current.applicationRowId).toBeNull();
            expect(result.current.vendorBusiness).toBeNull();
            expect(getVendorBusinessDetailApi).not.toHaveBeenCalled();
            expect(mockSetDirectors).not.toHaveBeenCalled();
        });

        it('seeds the business id from the pre-payment vendor selection and loads the business', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                engagementId: 'ENG-1',
                formData: { vendor: { applicationId: 555 } },
            });

            const { result } = renderHook(() => useAmendmentApplicationData());

            await waitFor(() => expect(result.current.vendorBusiness).toEqual(business));
            expect(result.current.initialValues).toEqual({ ...EMPTY_AMENDMENT_VALUES, selectedVendorBusinessId: '555' });
            expect(result.current.currentStep).toBe(0);
            expect(result.current.engagementId).toBe('ENG-1');
            expect(result.current.applicationRowId).toBe(7);
            expect(result.current.isFetchingBusiness).toBe(false);
            expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', 555);
            expect(mockSetDirectors).toHaveBeenCalledWith(mockDirectors);
        });

        it('resumes a saved form at the saved step and loads its business', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: {
                    currentStep: 0,
                    amendmentForm: { selectedVendorBusinessId: '777', gstin: '29ABCDE1234F1Z5' },
                    vendor: { applicationId: 555 },
                },
            });

            const { result } = renderHook(() => useAmendmentApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(0);
            expect(result.current.initialValues).toEqual({
                ...EMPTY_AMENDMENT_VALUES,
                selectedVendorBusinessId: '777',
                gstin: '29ABCDE1234F1Z5',
            });
            await waitFor(() => expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', '777'));
        });

        it('falls back to the vendor application id when the saved form has no business id', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: { amendmentForm: { gstin: '29ABCDE1234F1Z5' }, vendor: { applicationId: 555 } },
            });

            const { result } = renderHook(() => useAmendmentApplicationData());

            await waitFor(() => expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', 555));
            // NOTE: the saved form wins over the vendor seed, so selectedVendorBusinessId stays blank
            // even though the business was loaded from the vendor id.
            expect(result.current.initialValues.selectedVendorBusinessId).toBe('');
        });

        it('lands on Review for drafts saved without a step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: { amendmentForm: { gstin: '29ABCDE1234F1Z5' } },
            });

            const { result } = renderHook(() => useAmendmentApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(1);
            expect(getVendorBusinessDetailApi).not.toHaveBeenCalled();
        });

        it.each([
            [99, 1],
            [-3, 0],
        ])('clamps saved step %s to %s', async (savedStep, expected) => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { currentStep: savedStep } });

            const { result } = renderHook(() => useAmendmentApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(expected);
        });

        it('clears the business and directors when the business lookup returns nothing', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { vendor: { applicationId: 555 } } });
            (getVendorBusinessDetailApi as Mock).mockResolvedValue(null);

            const { result } = renderHook(() => useAmendmentApplicationData());

            await waitFor(() => expect(mockSetDirectors).toHaveBeenCalledWith([]));
            expect(result.current.vendorBusiness).toBeNull();
            expect(result.current.isFetchingBusiness).toBe(false);
        });

        it('flags the business as fetching until the lookup resolves', async () => {
            let resolveBusiness: (value: unknown) => void = () => {};
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { vendor: { applicationId: 555 } } });
            (getVendorBusinessDetailApi as Mock).mockReturnValue(
                new Promise((resolve) => {
                    resolveBusiness = resolve;
                })
            );

            const { result } = renderHook(() => useAmendmentApplicationData());

            await waitFor(() => expect(result.current.isFetchingBusiness).toBe(true));
            await act(async () => {
                resolveBusiness({ business, directors: [] });
            });
            expect(result.current.isFetchingBusiness).toBe(false);
            expect(result.current.vendorBusiness).toEqual(business);
        });
    });

    describe('HSN search', () => {
        it('searches and stores the results', async () => {
            const results = [{ code: '1001', description: 'Wheat', display: 'HSN - 1001 - Wheat' }];
            (searchHsnCodeApi as Mock).mockResolvedValue(results);
            const { result } = renderHook(() => useAmendmentApplicationData());

            act(() => result.current.handleHsnSearch('wheat'));

            expect(result.current.isSearchingHsn).toBe(true);
            await waitFor(() => expect(result.current.isSearchingHsn).toBe(false));
            expect(searchHsnCodeApi).toHaveBeenCalledWith(1, 'corporate', 'wheat');
            expect(result.current.hsnSearchResults).toEqual(results);
        });

        it('clears the results without calling the API for a blank term', async () => {
            const results = [{ code: '1001', description: 'Wheat', display: 'HSN - 1001 - Wheat' }];
            (searchHsnCodeApi as Mock).mockResolvedValue(results);
            const { result } = renderHook(() => useAmendmentApplicationData());

            act(() => result.current.handleHsnSearch('wheat'));
            await waitFor(() => expect(result.current.hsnSearchResults).toEqual(results));

            act(() => result.current.handleHsnSearch('   '));

            expect(result.current.hsnSearchResults).toEqual([]);
            expect(result.current.isSearchingHsn).toBe(false);
            expect(searchHsnCodeApi).toHaveBeenCalledTimes(1);
        });
    });
});
