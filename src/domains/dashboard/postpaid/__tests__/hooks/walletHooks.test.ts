import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidTransactions, getPostpaidWallet } from '../../api/postpaidApi';
import usePostpaidTransactions from '../../hooks/usePostpaidTransactions';
import usePostpaidWallet from '../../hooks/usePostpaidWallet';

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));

vi.mock('../../api/postpaidApi', () => ({
    getPostpaidWallet: vi.fn(),
    getPostpaidTransactions: vi.fn(),
}));

const ctx = { userType: 'corporate', userId: 11 };

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'corporate', id: 11 } } })
    );
});

describe('usePostpaidWallet', () => {
    it('loads the wallet for the session corporate', async () => {
        (getPostpaidWallet as unknown as Mock).mockResolvedValue({ wallet: { id: '7' } });

        const { result } = renderHook(() => usePostpaidWallet());

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(getPostpaidWallet).toHaveBeenCalledWith(ctx);
        expect(result.current.wallet).toEqual({ id: '7' });
        expect(result.current.loadFailed).toBe(false);
    });

    it('flags a failed load', async () => {
        (getPostpaidWallet as unknown as Mock).mockResolvedValue(false);

        const { result } = renderHook(() => usePostpaidWallet());

        await waitFor(() => expect(result.current.loadFailed).toBe(true));
        expect(result.current.wallet).toBeNull();
    });
});

describe('usePostpaidTransactions', () => {
    it('pages with the filters and refetches when they change', async () => {
        (getPostpaidTransactions as unknown as Mock).mockResolvedValue({
            count: 1,
            rows: [{ id: '1' }],
        });
        const query = { service: '', from: '', to: '', q: '', page: 1, itemsPerPage: 10 };

        const { result, rerender } = renderHook(props => usePostpaidTransactions(props), {
            initialProps: query,
        });

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(getPostpaidTransactions).toHaveBeenCalledWith(ctx, query);
        expect(result.current.rows).toEqual([{ id: '1' }]);
        expect(result.current.count).toBe(1);

        rerender({ ...query, q: 'tata', page: 2 });
        await waitFor(() => expect(getPostpaidTransactions).toHaveBeenCalledTimes(2));
        expect(getPostpaidTransactions).toHaveBeenLastCalledWith(ctx, {
            ...query,
            q: 'tata',
            page: 2,
        });
    });

    it('empties the list when the call fails', async () => {
        (getPostpaidTransactions as unknown as Mock).mockResolvedValue(false);

        const { result } = renderHook(() => usePostpaidTransactions({ page: 1, itemsPerPage: 10 }));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.rows).toEqual([]);
        expect(result.current.count).toBe(0);
    });
});
