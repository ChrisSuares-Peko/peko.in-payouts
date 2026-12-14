import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { getGovernmentServiceApplicationApi, getGovtServicesListApi } from '../../apis';
import useObjectionApplicationData from '../../hooks/useObjectionApplicationData';
import { Service } from '../../types';
import { EMPTY_OBJECTION_VALUES } from '../../utils/objectionForm';

const mockNavigate = vi.fn();
const mockDispatch = vi.fn();
let mockLocationState: unknown = null;

vi.mock('react-router-dom', () => ({
    useParams: () => ({ serviceId: '20' }),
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
}));

vi.mock('../../hooks/useGovtServicesListApi', () => ({
    mapApiItem: (item: Service) => item,
}));

const mockService: Service = {
    id: 20,
    serviceId: 200,
    name: 'Trademark Objection',
    slug: 'trademark-objection',
    accessKey: 'govt_trademark_objection',
    description: 'Respond to a trademark objection',
    category: 'Trademark',
    tab: 'Mandatory',
    duration: '7 days',
    price: 3000,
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

describe('useObjectionApplicationData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocationState = null;
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue(null);
        (getGovtServicesListApi as Mock).mockResolvedValue([]);
        mockStore(mockService);
    });

    it('exposes user details and navigate', async () => {
        const { result } = renderHook(() => useObjectionApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.userId).toBe(1);
        expect(result.current.role).toBe('corporate');
        expect(result.current.navigate).toBe(mockNavigate);
        expect(result.current.selectedService).toEqual(mockService);
    });

    it('treats a selected service with a different id as not selected', async () => {
        mockStore({ ...mockService, id: 99 }, [mockService]);

        const { result } = renderHook(() => useObjectionApplicationData());

        expect(result.current.selectedService).toBeNull();
        expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        expect(getGovernmentServiceApplicationApi).not.toHaveBeenCalled();
    });

    it('dispatches the cached service when none is selected', () => {
        mockStore(null, [mockService]);

        renderHook(() => useObjectionApplicationData());

        expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
        expect(getGovtServicesListApi).not.toHaveBeenCalled();
    });

    it('fetches the services list when the service is not cached', async () => {
        mockStore(null);
        (getGovtServicesListApi as Mock).mockResolvedValue([{ ...mockService, id: 1 }, mockService]);

        const { result } = renderHook(() => useObjectionApplicationData());

        expect(result.current.isFetchingService).toBe(true);
        await waitFor(() => expect(result.current.isFetchingService).toBe(false));
        expect(getGovtServicesListApi).toHaveBeenCalledWith(1, 'corporate');
        expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: mockService }));
    });

    it('does not dispatch when the fetched list has no match', async () => {
        mockStore(null);
        (getGovtServicesListApi as Mock).mockResolvedValue([{ ...mockService, id: 1 }]);

        const { result } = renderHook(() => useObjectionApplicationData());

        await waitFor(() => expect(result.current.isFetchingService).toBe(false));
        expect(mockDispatch).not.toHaveBeenCalled();
        expect(result.current.hasCheckedDraft).toBe(false);
    });

    it('passes the application row id from navigation state to the draft lookup', async () => {
        mockLocationState = { applicationRowId: 7 };

        renderHook(() => useObjectionApplicationData());

        await waitFor(() =>
            expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_trademark_objection', 7)
        );
    });

    it('passes null as the row id when there is no navigation state', async () => {
        renderHook(() => useObjectionApplicationData());

        await waitFor(() =>
            expect(getGovernmentServiceApplicationApi).toHaveBeenCalledWith(1, 'corporate', 'govt_trademark_objection', null)
        );
    });

    it('stays on the first step with empty values when there is no draft', async () => {
        const { result } = renderHook(() => useObjectionApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.currentStep).toBe(0);
        expect(result.current.initialValues).toEqual(EMPTY_OBJECTION_VALUES);
        expect(result.current.gid).toBeNull();
        expect(result.current.engagementId).toBeNull();
        expect(result.current.applicationRowId).toBeNull();
    });

    it('resumes a draft at the saved step with the saved values', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({
            id: 7,
            gid: 'GID-1',
            engagementId: 'ENG-1',
            formData: { currentStep: 1, objectionForm: { applicationNumber: '1234567', brand: 'Peko' } },
        });

        const { result } = renderHook(() => useObjectionApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.currentStep).toBe(1);
        expect(result.current.gid).toBe('GID-1');
        expect(result.current.engagementId).toBe('ENG-1');
        expect(result.current.applicationRowId).toBe(7);
        expect(result.current.initialValues).toEqual({ ...EMPTY_OBJECTION_VALUES, applicationNumber: '1234567', brand: 'Peko' });
    });

    it('clamps an out-of-range saved step to the last step', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { currentStep: 99 } });

        const { result } = renderHook(() => useObjectionApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.currentStep).toBe(1);
    });

    it('clamps a negative saved step to the first step', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { currentStep: -3 } });

        const { result } = renderHook(() => useObjectionApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.currentStep).toBe(0);
    });

    it('lands on Review for older drafts saved without a step', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, formData: { objectionForm: { brand: 'Peko' } } });

        const { result } = renderHook(() => useObjectionApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.currentStep).toBe(1);
    });

    it('stays on the first step for a draft without form data', async () => {
        (getGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7, engagementId: 'ENG-1' });

        const { result } = renderHook(() => useObjectionApplicationData());

        await waitFor(() => expect(result.current.hasCheckedDraft).toBe(true));
        expect(result.current.currentStep).toBe(0);
        expect(result.current.initialValues).toEqual(EMPTY_OBJECTION_VALUES);
    });
});
