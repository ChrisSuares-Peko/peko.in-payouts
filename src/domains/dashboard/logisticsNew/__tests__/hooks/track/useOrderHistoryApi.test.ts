import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useOrderHistoryApi } from '../../../hooks/track/useOrderHistoryApi';

const { getTransactionsApiMock, state } = vi.hoisted(() => ({
    getTransactionsApiMock: vi.fn(),
    state: { reducer: { auth: { role: 'agency', id: 42 } } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../api', () => ({
    getTransactionsApi: getTransactionsApiMock,
}));

const params = {
    page: 1,
    itemsPerPage: 10,
    search: 'abc',
    sort: 'desc',
    from: '2026-01-01',
    to: '2026-01-31',
} as any;

describe('useOrderHistoryApi', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('fetches orders with the filter params and exposes result/count', async () => {
        const rows = [{ id: 1 }, { id: 2 }];
        getTransactionsApiMock.mockResolvedValue({ result: rows, totalData: 25 });
        const { result } = renderHook(() => useOrderHistoryApi(params));
        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(getTransactionsApiMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'agency',
            ...params,
        });
        expect(result.current.orders).toEqual(rows);
        expect(result.current.count).toBe(25);
    });

    it('keeps empty orders and stops loading on failure', async () => {
        getTransactionsApiMock.mockResolvedValue(false);
        const { result } = renderHook(() => useOrderHistoryApi(params));
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.orders).toEqual([]);
        expect(result.current.count).toBeUndefined();
    });

    it('refetches when a filter param changes', async () => {
        getTransactionsApiMock.mockResolvedValue({ result: [], totalData: 0 });
        const { rerender, result } = renderHook(p => useOrderHistoryApi(p), {
            initialProps: params,
        });
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        rerender({ ...params, page: 2 });
        await waitFor(() => expect(getTransactionsApiMock).toHaveBeenCalledTimes(2));
        expect(getTransactionsApiMock).toHaveBeenLastCalledWith(
            expect.objectContaining({ page: 2 })
        );
    });
});
