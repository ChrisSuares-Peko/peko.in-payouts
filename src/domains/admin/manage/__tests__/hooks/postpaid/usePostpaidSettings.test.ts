import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidSettings } from '../../../api/postpaid/settings';
import usePostpaidSettings from '../../../hooks/postpaid/usePostpaidSettings';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('../../../api/postpaid/settings', () => ({
    getPostpaidSettings: vi.fn(),
    updatePostpaidSettings: vi.fn(),
}));

const settings = {
    id: '1',
    tenantId: 'peko',
    paymentDays: 5,
    graceDays: 7,
    retryDays: [1, 3],
    eligibleServices: ['gift-card'],
    approvalLimit: '100000.00',
    lateFee: null,
    paymentMethods: ['autopay', 'bankTransfer'],
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
};

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
    (getPostpaidSettings as unknown as Mock).mockResolvedValue({
        settings,
        pendingApprovalId: '3',
    });
});

describe('usePostpaidSettings', () => {
    it('loads the settings and the pending approval for the session admin', async () => {
        const { result } = renderHook(() => usePostpaidSettings());

        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(getPostpaidSettings).toHaveBeenCalledWith('system_user', 9);
        expect(result.current.settings).toEqual(settings);
        expect(result.current.pendingApprovalId).toBe('3');
        expect(result.current.loadFailed).toBe(false);
    });

    it('reports a failed load and keeps nothing', async () => {
        (getPostpaidSettings as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => usePostpaidSettings());

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.settings).toBeNull();
        expect(result.current.loadFailed).toBe(true);
    });

    it('keeps null settings when nothing is configured yet', async () => {
        (getPostpaidSettings as unknown as Mock).mockResolvedValue({
            settings: null,
            pendingApprovalId: null,
        });
        const { result } = renderHook(() => usePostpaidSettings());

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.settings).toBeNull();
        expect(result.current.pendingApprovalId).toBeNull();
        expect(result.current.loadFailed).toBe(false);
    });

    it('fetches again on refetch', async () => {
        const { result } = renderHook(() => usePostpaidSettings());
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        await act(async () => {
            await result.current.refetch();
        });

        expect(getPostpaidSettings).toHaveBeenCalledTimes(2);
    });
});
