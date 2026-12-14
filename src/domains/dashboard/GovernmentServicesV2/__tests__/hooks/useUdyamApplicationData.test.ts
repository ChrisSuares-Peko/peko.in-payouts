import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { getGovernmentServiceApplicationApi, getGovtServicesListApi } from '../../apis';
import { getUdyamBusinessApi } from '../../apis/udyam';
import useUdyamApplicationData from '../../hooks/useUdyamApplicationData';
import { Service } from '../../types';
import { EMPTY_NIC_CODE, EMPTY_UDYAM_VALUES } from '../../utils/udyamForm';

const mockDispatch = vi.fn();
const mockSetDirectors = vi.fn();
const mockAddDirector = vi.fn();
const mockDirectorsState = {
    directors: [],
    isLoadingDirectors: false,
    isSavingDirector: false,
    addDirector: mockAddDirector,
    setDirectors: mockSetDirectors,
};
let mockLocationState: unknown = null;

vi.mock('react-router-dom', () => ({
    useParams: () => ({ serviceId: '17' }),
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
}));

vi.mock('../../apis/udyam', () => ({
    getUdyamBusinessApi: vi.fn(),
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

vi.mock('../../hooks/useVendorDirectors', () => ({
    default: () => mockDirectorsState,
}));

const mockService: Service = {
    id: 17,
    serviceId: 170,
    name: 'UDYAM Registration',
    slug: 'udyam-registration',
    accessKey: 'govt_udyam',
    description: 'Register for UDYAM',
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

const emptyBank = { hasVendorBank: false, accountName: '', accountType: '', bankName: '', bankAccountNumber: '', ifscCode: '' };
const linkedDraft = (formData: Record<string, unknown> = {}) => ({
    id: 7,
    engagementId: 'ENG-1',
    formData: { vendor: { applicationId: 500, gid: 'GID-V' }, profile: { entityType: 'Partnership' }, ...formData },
});

describe('useUdyamApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocationState = null;
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, engagementId: 'ENG-1' });
        (getGovtServicesListApi as Mock).mockResolvedValue([]);
        (getUdyamBusinessApi as Mock).mockResolvedValue({ people: [], businessAadhaar: '', bank: emptyBank });
        mockStore(mockService);
    });

    describe('service resolution', () => {
        it('dispatches the cached service without fetching', () => {
            mockStore(null, [mockService]);

            renderHook(() => useUdyamApplicationData());

            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
            expect(getGovtServicesListApi).not.toHaveBeenCalled();
        });

        it('fetches the services list when nothing is cached', async () => {
            mockStore(null);
            (getGovtServicesListApi as Mock).mockResolvedValue([mockService]);

            const { result } = renderHook(() => useUdyamApplicationData());

            expect(result.current.isFetchingService).toBe(true);
            await waitFor(() => expect(result.current.isFetchingService).toBe(false));
            expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        });
    });

    describe('draft', () => {
        it('seeds a fresh application from the pre-payment profile', async () => {
            mockLocationState = { applicationRowId: 55 };
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                engagementId: 'ENG-1',
                formData: {
                    profile: {
                        legalBusinessName: 'Acme Pvt Ltd',
                        phoneNumber: '9876543210',
                        email: 'a@acme.com',
                        entityType: 'Proprietorship',
                        pan: 'ABCPD1234F',
                    },
                },
            });

            const { result } = renderHook(() => useUdyamApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_udyam', 55);
            expect(result.current.applicationRowId).toBe(7);
            expect(result.current.engagementId).toBe('ENG-1');
            expect(result.current.isLocked).toBe(false);
            expect(result.current.currentStep).toBe(0);
            expect(result.current.initialValues).toEqual({
                ...EMPTY_UDYAM_VALUES,
                companyName: 'Acme Pvt Ltd',
                mobile: '9876543210',
                email: 'a@acme.com',
                organisationType: 'Proprietary',
                pan: 'ABCPD1234F',
                nicCodes: [EMPTY_NIC_CODE],
            });
        });

        it('keeps saved values over the profile and clamps the saved step', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
                id: 7,
                formData: {
                    profile: { legalBusinessName: 'Profile Name', entityType: 'Proprietorship' },
                    udyamForm: { companyName: 'Saved Name', organisationType: 'Trust', nicActivity: 'A', nic5DigitCode: '10101' },
                    udyamCurrentStep: 12,
                },
            });

            const { result } = renderHook(() => useUdyamApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.initialValues.companyName).toBe('Saved Name');
            expect(result.current.initialValues.organisationType).toBe('Trust');
            expect(result.current.initialValues.nicCodes).toEqual([{ activity: 'A', nic2: '', nic4: '', nic5: '10101' }]);
            expect(result.current.currentStep).toBe(3);
        });

        it('maps the old "Other" gender to Transgender', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { udyamForm: { gender: 'Other' } } });

            const { result } = renderHook(() => useUdyamApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(result.current.initialValues.gender).toBe('Transgender');
        });

        it('locks a completed application', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, status: 'COMPLETED' });

            const { result } = renderHook(() => useUdyamApplicationData());

            await waitFor(() => expect(result.current.isLocked).toBe(true));
        });
    });

    describe('linked business', () => {
        it('loads people, the business Aadhaar and the bank record', async () => {
            const people = [{ people_id: 'P-1' }];
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(linkedDraft());
            (getUdyamBusinessApi as Mock).mockResolvedValue({
                people,
                businessAadhaar: '1234 5678 9012',
                bank: { hasVendorBank: true, accountName: 'Acme', accountType: '', bankName: 'HDFC', bankAccountNumber: '', ifscCode: '' },
            });

            const { result } = renderHook(() => useUdyamApplicationData());

            await waitFor(() => expect(result.current.hasVendorBank).toBe(true));
            expect(getUdyamBusinessApi).toHaveBeenCalledWith(1, 'corporate', 500);
            expect(mockSetDirectors).toHaveBeenCalledWith(people);
            expect(result.current.vendorApplicationId).toBe(500);
            expect(result.current.initialValues.aadhaarNumber).toBe('123456789012');
            expect(result.current.initialValues.bank).toEqual({
                accountName: 'Acme',
                accountType: '',
                bankName: 'HDFC',
                bankAccountNumber: '',
                ifscCode: '',
            });
        });

        it('keeps a saved Aadhaar and typed bank lines the vendor does not supply', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(
                linkedDraft({
                    udyamForm: {
                        aadhaarNumber: '111122223333',
                        bank: { accountName: 'Typed', accountType: 'SAVINGS', bankName: 'SBI', bankAccountNumber: '999999999', ifscCode: 'SBIN0000001' },
                    },
                })
            );
            (getUdyamBusinessApi as Mock).mockResolvedValue({
                people: [],
                businessAadhaar: '444455556666',
                bank: { ...emptyBank, bankName: 'HDFC' },
            });

            const { result } = renderHook(() => useUdyamApplicationData());

            await waitFor(() => expect(result.current.initialValues.bank.bankName).toBe('HDFC'));
            expect(result.current.initialValues.aadhaarNumber).toBe('111122223333');
            expect(result.current.initialValues.bank.accountName).toBe('Typed');
            expect(result.current.hasVendorBank).toBe(false);
        });

        it('does not load a business when none is linked', async () => {
            const { result } = renderHook(() => useUdyamApplicationData());

            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
            expect(getUdyamBusinessApi).not.toHaveBeenCalled();
            expect(result.current.directorKit.canAdd).toBe(false);
        });
    });

    describe('director kit', () => {
        it('offers the relationship list for the pre-payment entity type', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(linkedDraft());

            const { result } = renderHook(() => useUdyamApplicationData());

            await waitFor(() => expect(result.current.directorKit.canAdd).toBe(true));
            expect(result.current.directorKit.relationshipOptions.map((o) => o.value)).toEqual(['Partner', 'Witness']);
        });

        it('saves a director against the vendor gid, preferring the draft gid', async () => {
            (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ ...linkedDraft(), gid: 'GID-D' });
            mockAddDirector.mockResolvedValue({ peopleId: 'P-9' });
            const director = { first_name: 'Asha' };

            const { result } = renderHook(() => useUdyamApplicationData());
            await waitFor(() => expect(result.current.directorKit.canAdd).toBe(true));

            let saved;
            await act(async () => {
                saved = await result.current.directorKit.save(director);
            });

            expect(saved).toEqual({ peopleId: 'P-9' });
            expect(mockAddDirector).toHaveBeenCalledWith(director, 'GID-D', 500);
        });

        it('refuses to save without a linked business', async () => {
            const { result } = renderHook(() => useUdyamApplicationData());
            await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));

            await expect(result.current.directorKit.save({ first_name: 'Asha' })).resolves.toBeNull();
            expect(mockAddDirector).not.toHaveBeenCalled();
        });
    });
});
