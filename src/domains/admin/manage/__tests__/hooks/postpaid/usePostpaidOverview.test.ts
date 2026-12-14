import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidOverview } from '../../../api/postpaid/overview';
import usePostpaidOverview, { navCountsOf } from '../../../hooks/postpaid/usePostpaidOverview';
import { PostpaidOverview } from '../../../types/postpaid/overview';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('../../../api/postpaid/overview', () => ({
    getPostpaidOverview: vi.fn(),
}));

const overview = {
    counts: {
        applications: { needingMe: 4 },
        approvalsWaitingForMe: 2,
        paymentsToVerify: 3,
    },
    portfolio: {},
    setup: {},
    nextUp: [],
} as unknown as PostpaidOverview;

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
    (getPostpaidOverview as unknown as Mock).mockResolvedValue(overview);
});

describe('usePostpaidOverview', () => {
    it('loads the overview for the session admin', async () => {
        const { result } = renderHook(() => usePostpaidOverview());

        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(getPostpaidOverview).toHaveBeenCalledWith('system_user', 9);
        expect(result.current.overview).toBe(overview);
        expect(result.current.loadFailed).toBe(false);
    });

    it('flags a failed load and recovers on refetch', async () => {
        (getPostpaidOverview as unknown as Mock).mockResolvedValueOnce(false);
        const { result } = renderHook(() => usePostpaidOverview());

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.overview).toBeNull();
        expect(result.current.loadFailed).toBe(true);

        await result.current.refetch();

        await waitFor(() => expect(result.current.overview).toBe(overview));
        expect(result.current.loadFailed).toBe(false);
    });
});

describe('navCountsOf', () => {
    it('picks the three badge counts and answers null without an overview', () => {
        expect(navCountsOf(overview)).toEqual({ applications: 4, approvals: 2, payments: 3 });
        expect(navCountsOf(null)).toBeNull();
    });
});
