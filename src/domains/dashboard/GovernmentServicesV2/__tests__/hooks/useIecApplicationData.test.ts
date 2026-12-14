import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getPeopleKycDocumentsApi,
    getVendorBusinessesApi,
    getVendorServiceDocumentsApi,
} from '../../apis';
import { getIecDropdownsApi } from '../../apis/iec';
import useIecApplicationData from '../../hooks/useIecApplicationData';
import { Service } from '../../types';
import { EMPTY_IEC_VALUES } from '../../utils/iecForm';

const mockNavigate = vi.fn();
const mockDispatch = vi.fn();
const mockLoadDirectors = vi.fn();
const mockAddDirector = vi.fn();
let mockLocationState: unknown = null;
let mockCompanyName = '';

// Stable references — a fresh array each render would re-trigger effects.
const mockDirectors = [{ people_id: 'P-1', first_name: 'John' }];
const mockVendorDirectors = {
    directors: mockDirectors,
    isLoadingDirectors: false,
    isSavingDirector: false,
    loadDirectors: mockLoadDirectors,
    addDirector: mockAddDirector,
};

vi.mock('react-router-dom', () => ({
    useParams: () => ({ serviceId: '11' }),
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

vi.mock('../../hooks/useVendorDirectors', () => ({
    default: () => mockVendorDirectors,
}));

vi.mock('../../apis', () => ({
    getGovernmentServiceApplicationApi: vi.fn(),
    getGovtServicesListApi: vi.fn(),
    getPeopleKycDocumentsApi: vi.fn(),
    getVendorBusinessesApi: vi.fn(),
    getVendorServiceDocumentsApi: vi.fn(),
}));

vi.mock('../../apis/iec', () => ({
    getIecDropdownsApi: vi.fn(),
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

const mockService: Service = {
    id: 11,
    serviceId: 110,
    name: 'Import Export Code',
    slug: 'import-export-code',
    accessKey: 'govt_iec',
    description: 'Get your IEC',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 2000,
    govtFee: 500,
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
    { application_id: 555, business_name: 'Peko Pvt Ltd', constitution: 'Private Limited Company' },
    { application_id: 556, business_name: 'Other Co', constitution: 'Trust' },
];

describe('useIecApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocationState = null;
        mockCompanyName = '';
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(null);
        (getGovtServicesListApi as Mock).mockResolvedValue([]);
        (getVendorBusinessesApi as Mock).mockResolvedValue([]);
        (getVendorServiceDocumentsApi as Mock).mockResolvedValue([]);
        (getPeopleKycDocumentsApi as Mock).mockResolvedValue([]);
        (getIecDropdownsApi as Mock).mockResolvedValue({ goods: ['Rice'], services: ['Consulting'] });
        mockStore(mockService);
    });

    describe('import/export dropdowns', () => {
        it('merges goods and services into one options list and keeps them separately too', async () => {
            const { result } = renderHook(() => useIecApplicationData());

            expect(result.current.isLoadingImportExportOptions).toBe(true);
            await waitFor(() => expect(result.current.isLoadingImportExportOptions).toBe(false));
            expect(getIecDropdownsApi).toHaveBeenCalledWith(1, 'corporate');
            expect(result.current.importExportOptions).toEqual([
                { label: 'Rice', value: 'Rice' },
                { label: 'Consulting', value: 'Consulting' },
            ]);
            expect(result.current.iecGoods).toEqual(['Rice']);
            expect(result.current.iecServices).toEqual(['Consulting']);
        });

        it('falls back to empty lists when the dropdowns API fails', async () => {
            (getIecDropdownsApi as Mock).mockResolvedValue(null);

            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.isLoadingImportExportOptions).toBe(false));
            expect(result.current.importExportOptions).toEqual([]);
            expect(result.current.iecGoods).toEqual([]);
            expect(result.current.iecServices).toEqual([]);
        });
    });

    describe('service resolution', () => {
        it('ignores a selected service from a different route and dispatches the cached one', () => {
            mockStore({ ...mockService, id: 99 }, [mockService]);

            const { result } = renderHook(() => useIecApplicationData());

            expect(result.current.selectedService).toBeNull();
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
            expect(getGovtServicesListApi).not.toHaveBeenCalled();
        });

        it('fetches the services list when not cached', async () => {
            mockStore(null);
            (getGovtServicesListApi as Mock).mockResolvedValue([mockService]);

            const { result } = renderHook(() => useIecApplicationData());

            expect(result.current.isFetchingService).toBe(true);
            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        });

        it('dispatches the fallback service when the list has no match', async () => {
            mockStore(null);
            const fallbackService = { ...mockService, name: 'Fallback' };
            mockLocationState = { fallbackService };

            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: fallbackService }));
        });

        it('dispatches nothing when neither the list nor navigation state has the service', async () => {
            mockStore(null);

            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).not.toHaveBeenCalled();
            expect(result.current.hasCheckedDraft).toBe(false);
        });
    });

    describe('draft', () => {
        it('passes the row id from navigation state', async () => {
            mockLocationState = { applicationRowId: 7 };

            renderHook(() => useIecApplicationData());

            await waitFor(() =>
                expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_iec', 7)
            );
        });

        it('starts on the first step with empty values when there is no draft', async () => {
            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.applicationRowId).toBeNull();
            expect(result.current.gid).toBeNull();
            expect(result.current.engagementId).toBeNull();
            expect(result.current.currentStep).toBe(0);
            expect(result.current.initialValues).toEqual(EMPTY_IEC_VALUES);
            expect(result.current.uploadedDocuments).toEqual({});
            expect(result.current.uploadedKycDocuments).toEqual({});
        });

        it('restores ids, saved form, uploaded documents and the saved step', async () => {
            const uploaded = { 21: { fileUrl: 'u', fileName: 'gst.pdf', docName: 'GST Certificate' } };
            const kyc = { 11: { fileUrl: 'k', fileName: 'pan.pdf', docName: 'PAN Card' } };
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                gid: 'GID-1',
                engagementId: 'ENG-1',
                formData: {
                    iecForm: { salutation: 'Mr.', preferredSectors: ['Import'] },
                    vendorServiceDocuments: uploaded,
                    peopleKycDocuments: kyc,
                    currentStep: 1,
                },
            });

            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.applicationRowId).toBe(7);
            expect(result.current.gid).toBe('GID-1');
            expect(result.current.engagementId).toBe('ENG-1');
            expect(result.current.initialValues).toEqual({ ...EMPTY_IEC_VALUES, salutation: 'Mr.', preferredSectors: ['Import'] });
            expect(result.current.uploadedDocuments).toEqual(uploaded);
            expect(result.current.uploadedKycDocuments).toEqual(kyc);
            expect(result.current.currentStep).toBe(1);
        });

        it('jumps to the preview step for a saved form without a saved step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: { iecForm: { salutation: 'Mr.' } },
            });

            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.currentStep).toBe(2));
        });

        it.each([
            [-1, 0],
            [10, 2],
        ])('clamps a saved step of %s to %s', async (saved, expected) => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { currentStep: saved } });

            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.currentStep).toBe(expected);
        });
    });

    describe('businesses', () => {
        it('loads businesses scoped by the draft gid once the draft is checked', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, gid: 'GID-1' });
            (getVendorBusinessesApi as Mock).mockResolvedValue(businesses);

            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.isLoadingBusinesses).toBe(false));
            expect(getVendorBusinessesApi).toHaveBeenCalledWith(1, 'corporate', 'GID-1');
            expect(result.current.businesses).toEqual(businesses);
            expect(mockLoadDirectors).not.toHaveBeenCalled();
        });

        it('falls back to every business when the draft has no gid', async () => {
            renderHook(() => useIecApplicationData());

            await waitFor(() => expect(getVendorBusinessesApi).toHaveBeenCalledWith(1, 'corporate', null));
        });

        it('re-derives the business name and loads directors for a resumed business', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                gid: 'GID-1',
                formData: { iecForm: { businessApplicationId: '556' } },
            });
            (getVendorBusinessesApi as Mock).mockResolvedValue(businesses);

            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.businessName).toBe('Other Co'));
            expect(mockLoadDirectors).toHaveBeenCalledWith(556);
        });

        it('falls back to the company name when no business is picked', async () => {
            mockCompanyName = 'Profile Company';

            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.businessName).toBe('Profile Company'));
        });

        it('keeps a picked business name over the company name', async () => {
            mockCompanyName = 'Profile Company';
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: { iecForm: { businessApplicationId: '555' } },
            });
            (getVendorBusinessesApi as Mock).mockResolvedValue(businesses);

            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.businessName).toBe('Peko Pvt Ltd'));
        });
    });

    describe('documents', () => {
        it('does not fetch vendor documents on the first step', async () => {
            const { result } = renderHook(() => useIecApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(getVendorServiceDocumentsApi).not.toHaveBeenCalled();
        });

        it('fetches vendor documents for the service after the first step', async () => {
            const docs = [{ doc_name: 'GST Certificate', document_Nid: 21 }];
            (getVendorServiceDocumentsApi as Mock).mockResolvedValue(docs);
            const { result } = renderHook(() => useIecApplicationData());
            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));

            act(() => result.current.setCurrentStep(1));

            await waitFor(() => expect(result.current.vendorDocuments).toEqual(docs));
            expect(getVendorServiceDocumentsApi).toHaveBeenCalledWith(1, 'corporate', 110);
            expect(result.current.isLoadingDocuments).toBe(false);
        });

        it('loads KYC documents for a person', async () => {
            const kycDocs = [{ doc_name: 'PAN Card', doc_type: 'pdf', mandatory: 1, document_Nid: 11 }];
            (getPeopleKycDocumentsApi as Mock).mockResolvedValue(kycDocs);
            const { result } = renderHook(() => useIecApplicationData());

            act(() => result.current.loadKycDocuments('P-1'));

            expect(result.current.isLoadingKycDocFields).toBe(true);
            await waitFor(() => expect(result.current.kycDocFields).toEqual(kycDocs));
            expect(getPeopleKycDocumentsApi).toHaveBeenCalledWith(1, 'corporate', 'P-1');
            expect(result.current.isLoadingKycDocFields).toBe(false);
        });

        it('clears KYC documents without calling the API when there is no person', async () => {
            (getPeopleKycDocumentsApi as Mock).mockResolvedValue([{ doc_name: 'PAN Card', document_Nid: 11 }]);
            const { result } = renderHook(() => useIecApplicationData());
            act(() => result.current.loadKycDocuments('P-1'));
            await waitFor(() => expect(result.current.kycDocFields).toHaveLength(1));
            (getPeopleKycDocumentsApi as Mock).mockClear();

            act(() => result.current.loadKycDocuments(''));

            expect(result.current.kycDocFields).toEqual([]);
            expect(getPeopleKycDocumentsApi).not.toHaveBeenCalled();
        });
    });

    it('exposes the vendor directors hook values', () => {
        const { result } = renderHook(() => useIecApplicationData());

        expect(result.current.directors).toBe(mockDirectors);
        expect(result.current.loadDirectors).toBe(mockLoadDirectors);
        expect(result.current.addDirector).toBe(mockAddDirector);
        expect(result.current.navigate).toBe(mockNavigate);
    });
});
