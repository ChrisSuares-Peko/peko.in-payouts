import { act, renderHook, waitFor } from '@testing-library/react';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import {
    forceLogoutCorporate,
    getCorporateUserData,
    getKycStatus,
    getPackages,
} from '../api/index';
import useGetCorporateUserData from '../hooks/useGetCorporateUserData';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
    useAppSelector: (select: (state: unknown) => unknown) =>
        select({ reducer: { auth: { role: 'system-user', id: 3 } } }),
}));
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));
vi.mock('../api/index', () => ({
    addNewCorporateUser: vi.fn(),
    forceLogoutCorporate: vi.fn(),
    getCorporateUserData: vi.fn(),
    getFileBufferReportCorporate: vi.fn(),
    getKycStatus: vi.fn(),
    getPackages: vi.fn(),
    getUpdateStatus: vi.fn(),
    updateUserData: vi.fn(),
}));

const FILTERS = {
    searchText: '',
    page: 1,
    itemsPerPage: 10,
    partnerId: '',
    sort: 'DESC',
    sortField: 'createdAt',
    from: '2026-11-04',
    to: '2026-12-04',
};

const renderLoaded = async () => {
    const rendered = renderHook(() => useGetCorporateUserData(FILTERS));
    await waitFor(() => expect(rendered.result.current.isLoading).toBe(false));
    return rendered;
};

beforeEach(() => {
    vi.clearAllMocks();
    (getCorporateUserData as unknown as Mock).mockResolvedValue({ data: [], recordsTotal: 0 });
    (getKycStatus as unknown as Mock).mockResolvedValue(false);
    (getPackages as unknown as Mock).mockResolvedValue(false);
});

describe('useGetCorporateUserData · forceLogout', () => {
    it('logs the corporate out as the signed-in admin and confirms it', async () => {
        (forceLogoutCorporate as unknown as Mock).mockResolvedValue({ count: 2 });
        const { result } = await renderLoaded();

        let done: boolean | undefined;
        await act(async () => {
            done = await result.current.forceLogout(1320);
        });

        expect(forceLogoutCorporate).toHaveBeenCalledWith({
            userId: 3,
            userType: 'system-user',
            credentialId: 1320,
        });
        expect(done).toBe(true);
        expect(mockDispatch).toHaveBeenCalledWith(
            showToast({ description: 'User logged out successfully', variant: 'success' })
        );
    });

    it('tells the admin when the user was not logged in anywhere', async () => {
        (forceLogoutCorporate as unknown as Mock).mockResolvedValue({ count: 0 });
        const { result } = await renderLoaded();

        await act(async () => {
            await result.current.forceLogout(1320);
        });

        expect(mockDispatch).toHaveBeenCalledWith(
            showToast({ description: 'This user is not logged in on any device', variant: 'info' })
        );
    });

    it('adds no toast of its own when the request fails, since the API client already shows one', async () => {
        (forceLogoutCorporate as unknown as Mock).mockResolvedValue(false);
        const { result } = await renderLoaded();

        let done: boolean | undefined;
        await act(async () => {
            done = await result.current.forceLogout(1320);
        });

        expect(done).toBe(false);
        expect(mockDispatch).not.toHaveBeenCalled();
    });
});
