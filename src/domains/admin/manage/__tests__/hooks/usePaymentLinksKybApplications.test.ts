import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import {
    getPaymentLinksKybApplications,
    getPaymentLinksKybSummary,
} from '../../api/paymentLinksKyb';
import usePaymentLinksKybApplications from '../../hooks/paymentLinksKyb/usePaymentLinksKybApplications';
import { PaymentLinksKybFilters, PaymentLinksKybListResponse } from '../../types/paymentLinksKyb';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: unknown) => unknown) =>
        selector({ reducer: { auth: { role: 'system_user', id: 7 } } }),
}));

vi.mock('../../api/paymentLinksKyb', () => ({
    getPaymentLinksKybApplications: vi.fn(),
    getPaymentLinksKybSummary: vi.fn(),
}));

const USER = { userId: 7, userType: 'system_user' };
const FILTERS: PaymentLinksKybFilters = { searchText: '', status: '', page: 1, itemsPerPage: 10 };

const page = (credentialId: number, recordsTotal = 1): PaymentLinksKybListResponse => ({
    recordsTotal,
    data: [{ credentialId } as PaymentLinksKybListResponse['data'][number]],
});

const deferred = <T>() => {
    let resolve: (value: T) => void = () => {};
    const promise = new Promise<T>(done => {
        resolve = done;
    });
    return { promise, resolve };
};

describe('usePaymentLinksKybApplications', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (getPaymentLinksKybApplications as Mock).mockResolvedValue(page(42));
        (getPaymentLinksKybSummary as Mock).mockResolvedValue({ SUBMITTED: 1 });
    });

    it('loads the list and the summary for the signed-in admin', async () => {
        const { result } = renderHook(() => usePaymentLinksKybApplications(FILTERS));

        expect(result.current.isLoading).toBe(true);
        expect(result.current.summaryLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        await waitFor(() => expect(result.current.summaryLoading).toBe(false));

        expect(getPaymentLinksKybApplications).toHaveBeenCalledWith(USER, FILTERS);
        expect(getPaymentLinksKybSummary).toHaveBeenCalledWith(USER);
        expect(result.current.rows).toEqual(page(42).data);
        expect(result.current.count).toBe(1);
        expect(result.current.summary).toEqual({ SUBMITTED: 1 });
        expect(result.current.loadFailed).toBe(false);
    });

    it('reports a failed list load instead of showing an empty list', async () => {
        (getPaymentLinksKybApplications as Mock).mockResolvedValue(false);

        const { result } = renderHook(() => usePaymentLinksKybApplications(FILTERS));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.loadFailed).toBe(true);
        expect(result.current.rows).toEqual([]);
        expect(result.current.count).toBe(0);
    });

    it('stops the summary skeleton when the summary fails', async () => {
        (getPaymentLinksKybSummary as Mock).mockResolvedValue(false);

        const { result } = renderHook(() => usePaymentLinksKybApplications(FILTERS));

        await waitFor(() => expect(result.current.summaryLoading).toBe(false));
        expect(result.current.summary).toBeNull();
    });

    it('reloads the list when a filter changes, without reloading the summary', async () => {
        const { rerender } = renderHook(
            (filters: PaymentLinksKybFilters) => usePaymentLinksKybApplications(filters),
            { initialProps: FILTERS }
        );
        await waitFor(() => expect(getPaymentLinksKybApplications).toHaveBeenCalledTimes(1));

        rerender({ ...FILTERS, status: 'SUBMITTED' });

        await waitFor(() => expect(getPaymentLinksKybApplications).toHaveBeenCalledTimes(2));
        expect(getPaymentLinksKybApplications).toHaveBeenLastCalledWith(USER, {
            ...FILTERS,
            status: 'SUBMITTED',
        });
        expect(getPaymentLinksKybSummary).toHaveBeenCalledTimes(1);
    });

    it('keeps the rows of the latest filters when an older request answers last', async () => {
        const older = deferred<PaymentLinksKybListResponse>();
        const newer = deferred<PaymentLinksKybListResponse>();
        (getPaymentLinksKybApplications as Mock)
            .mockReturnValueOnce(older.promise)
            .mockReturnValueOnce(newer.promise);

        const { result, rerender } = renderHook(
            (filters: PaymentLinksKybFilters) => usePaymentLinksKybApplications(filters),
            { initialProps: FILTERS }
        );
        rerender({ ...FILTERS, page: 2 });

        await act(async () => {
            newer.resolve(page(2));
        });
        await act(async () => {
            older.resolve(page(1));
        });

        expect(result.current.rows).toEqual(page(2).data);
        expect(result.current.isLoading).toBe(false);
    });

    it('stays loading until the latest request answers, even if an older one answers first', async () => {
        const older = deferred<PaymentLinksKybListResponse>();
        const newer = deferred<PaymentLinksKybListResponse>();
        (getPaymentLinksKybApplications as Mock)
            .mockReturnValueOnce(older.promise)
            .mockReturnValueOnce(newer.promise);

        const { result, rerender } = renderHook(
            (filters: PaymentLinksKybFilters) => usePaymentLinksKybApplications(filters),
            { initialProps: FILTERS }
        );
        rerender({ ...FILTERS, page: 2 });

        await act(async () => {
            older.resolve(page(1));
        });
        expect(result.current.isLoading).toBe(true);
        expect(result.current.rows).toEqual([]);

        await act(async () => {
            newer.resolve(page(2));
        });
        expect(result.current.isLoading).toBe(false);
        expect(result.current.rows).toEqual(page(2).data);
    });

    it('reload() shows the loader again and clears an earlier failure', async () => {
        (getPaymentLinksKybApplications as Mock).mockResolvedValueOnce(false);
        const { result } = renderHook(() => usePaymentLinksKybApplications(FILTERS));
        await waitFor(() => expect(result.current.loadFailed).toBe(true));

        const retry = deferred<PaymentLinksKybListResponse>();
        (getPaymentLinksKybApplications as Mock).mockReturnValueOnce(retry.promise);
        act(() => {
            result.current.reload();
        });

        expect(result.current.isLoading).toBe(true);
        expect(result.current.loadFailed).toBe(false);

        await act(async () => {
            retry.resolve(page(42));
        });
        expect(result.current.isLoading).toBe(false);
        expect(result.current.rows).toEqual(page(42).data);
    });

    it('refresh() reloads the list and the summary in place, without the loader', async () => {
        const { result } = renderHook(() => usePaymentLinksKybApplications(FILTERS));
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        const refreshed = deferred<PaymentLinksKybListResponse>();
        (getPaymentLinksKybApplications as Mock).mockReturnValueOnce(refreshed.promise);
        (getPaymentLinksKybSummary as Mock).mockResolvedValueOnce({ SUBMITTED: 0, VERIFIED: 1 });
        act(() => {
            result.current.refresh();
        });

        expect(result.current.isLoading).toBe(false);
        expect(result.current.rows).toEqual(page(42).data);

        await act(async () => {
            refreshed.resolve(page(43, 2));
        });
        expect(result.current.rows).toEqual(page(43, 2).data);
        expect(result.current.count).toBe(2);
        await waitFor(() => expect(result.current.summary).toEqual({ SUBMITTED: 0, VERIFIED: 1 }));
    });

    it('keeps the current rows when a refresh fails', async () => {
        const { result } = renderHook(() => usePaymentLinksKybApplications(FILTERS));
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        (getPaymentLinksKybApplications as Mock).mockResolvedValueOnce(false);
        (getPaymentLinksKybSummary as Mock).mockResolvedValueOnce(false);
        await act(async () => {
            result.current.refresh();
        });

        expect(result.current.rows).toEqual(page(42).data);
        expect(result.current.loadFailed).toBe(false);
        expect(result.current.summary).toEqual({ SUBMITTED: 1 });
    });
});
