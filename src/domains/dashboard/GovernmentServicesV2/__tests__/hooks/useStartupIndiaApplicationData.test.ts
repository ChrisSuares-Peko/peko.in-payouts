import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessesApi,
    getVendorServiceDocumentsApi,
} from '../../apis';
import useStartupIndiaApplicationData from '../../hooks/useStartupIndiaApplicationData';
import { Service } from '../../types';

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

vi.mock('react-router-dom', () => ({
    useParams: () => ({ serviceId: '50' }),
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
    getVendorBusinessesApi: vi.fn(),
    getVendorServiceDocumentsApi: vi.fn(),
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

vi.mock('../../hooks/useVendorDirectors', () => ({
    default: () => mockDirectorsState,
}));

const mockService: Service = {
    id: 50,
    serviceId: 500,
    name: 'Startup India',
    slug: 'startup-india',
    accessKey: 'govt_startup_india',
    description: 'Register with Startup India',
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

const acme = { application_id: 11, business_name: 'Acme Pvt Ltd', constitution: 'Private Limited Company' };
const beta = { application_id: 12, business_name: 'Beta LLP', constitution: 'LLP' };

const draft = (formData: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => ({
    id: 7,
    gid: 'GID-1',
    engagementId: 'ENG-1',
    status: 'SUBMITTED',
    formData,
    ...extra,
});

describe('useStartupIndiaApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocationState = null;
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(draft());
        (getGovtServicesListApi as Mock).mockResolvedValue([]);
        (getVendorBusinessesApi as Mock).mockResolvedValue([]);
        (getVendorServiceDocumentsApi as Mock).mockResolvedValue([]);
        mockStore(mockService);
    });

    describe('service resolution', () => {
        it('starts as fetching when the service is not known yet', () => {
            mockStore(null);
            const { result } = renderHook(() => useStartupIndiaApplicationData());
            expect(result.current.isFetchingService).toBe(true);
        });

        it('dispatches the cached service and stops fetching', async () => {
            mockStore({ ...mockService, id: 99 }, [mockService]);

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            expect(result.current.selectedService).toBeNull();
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(getGovtServicesListApi).not.toHaveBeenCalled();
        });

        it('fetches the list, falling back to the navigation-state service', async () => {
            mockStore(null);
            const fallbackService = { ...mockService, name: 'Fallback' };
            mockLocationState = { fallbackService };

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(getGovtServicesListApi).toHaveBeenCalled());
            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: fallbackService }));
        });
    });

    describe('draft', () => {
        it('resumes the row from navigation state', async () => {
            mockLocationState = { applicationRowId: 55 };

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_startup_india', 55);
            expect(result.current.applicationRowId).toBe(7);
            expect(result.current.gid).toBe('GID-1');
            expect(result.current.engagementId).toBe('ENG-1');
            expect(result.current.isFiled).toBe(false);
            expect(result.current.currentStep).toBe(0);
        });

        it('marks only a COMPLETED row as filed', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(draft({}, { status: 'COMPLETED' }));

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.isFiled).toBe(true));
        });

        it('restores form values, draft count and clamps the saved step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(
                draft({ startupIndiaForm: { stage: 'Scaling' }, startupIndiaDrafts: 2, currentStep: 8 })
            );

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.initialValues.stage).toBe('Scaling');
            expect(result.current.savedDraftCount).toBe(2);
            expect(result.current.currentStep).toBe(2);
        });

        it('stays on Form 1 when a saved form has no step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(draft({ startupIndiaForm: { stage: 'Scaling' } }));

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(0);
        });

        it('prefers vendorServiceDocuments over objectionDocuments for saved uploads', async () => {
            const vendorDocs = { '1': { fileUrl: 'v', fileName: 'v.pdf', docName: 'A' } };
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(
                draft({ vendorServiceDocuments: vendorDocs, objectionDocuments: { '2': { fileUrl: 'o', fileName: 'o.pdf', docName: 'B' } } })
            );

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.uploadedDocuments).toEqual(vendorDocs));
        });

        it('falls back to objectionDocuments for saved uploads', async () => {
            const objectionDocs = { '2': { fileUrl: 'o', fileName: 'o.pdf', docName: 'B' } };
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(draft({ objectionDocuments: objectionDocs }));

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.uploadedDocuments).toEqual(objectionDocs));
        });
    });

    describe('businesses', () => {
        it('loads the gid businesses and auto-picks a single one', async () => {
            (getVendorBusinessesApi as Mock).mockResolvedValue([acme]);

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.isLoadingBusinesses).toBe(false));
            expect(getVendorBusinessesApi).toHaveBeenCalledWith(1, 'corporate', 'GID-1');
            expect(result.current.businessName).toBe('Acme Pvt Ltd');
            expect(mockLoadDirectors).toHaveBeenCalledWith(11);
            expect(result.current.initialValues.businessApplicationId).toBe('11');
            expect(result.current.initialValues.entityType).toBe('Private Limited Company');
        });

        it('does not auto-pick when there are several businesses and none saved', async () => {
            (getVendorBusinessesApi as Mock).mockResolvedValue([acme, beta]);

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.isLoadingBusinesses).toBe(false));
            expect(result.current.businesses).toEqual([acme, beta]);
            expect(result.current.businessName).toBe('');
            expect(mockLoadDirectors).not.toHaveBeenCalled();
        });

        it('re-selects the saved business and corrects a blank saved entity type', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(
                draft({ startupIndiaForm: { businessApplicationId: '12', entityType: '' } })
            );
            (getVendorBusinessesApi as Mock).mockResolvedValue([acme, beta]);

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.businessName).toBe('Beta LLP'));
            expect(mockLoadDirectors).toHaveBeenCalledWith(12);
            await waitFor(() => expect(result.current.initialValues.entityType).toBe('LLP'));
        });

        it('keeps the saved entity type when the business record has none', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(
                draft({ startupIndiaForm: { businessApplicationId: '12', entityType: 'LLP' } })
            );
            (getVendorBusinessesApi as Mock).mockResolvedValue([{ ...beta, constitution: '' }]);

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.businessName).toBe('Beta LLP'));
            expect(result.current.initialValues.entityType).toBe('LLP');
        });
    });

    describe('vendor documents', () => {
        it('are not fetched on Form 1', async () => {
            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(getVendorServiceDocumentsApi).not.toHaveBeenCalled();
        });

        it('are fetched once past Form 1', async () => {
            const docs = [{ doc_name: 'Incorporation Certificate', document_Nid: 1 }];
            (getVendorServiceDocumentsApi as Mock).mockResolvedValue(docs);
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(draft({ currentStep: 1 }));

            const { result } = renderHook(() => useStartupIndiaApplicationData());

            await waitFor(() => expect(result.current.vendorDocuments).toEqual(docs));
            expect(getVendorServiceDocumentsApi).toHaveBeenCalledWith(1, 'corporate', 500);
            expect(result.current.isLoadingDocuments).toBe(false);
        });
    });
});
