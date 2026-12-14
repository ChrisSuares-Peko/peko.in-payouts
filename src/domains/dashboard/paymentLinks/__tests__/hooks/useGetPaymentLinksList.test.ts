import { act, renderHook, waitFor } from '@testing-library/react';
import dayjs from 'dayjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import useGetPaymentLinksList from '../../hooks/useGetPaymentLinksList';

const mocks = vi.hoisted(() => ({ getPaymentLinksList: vi.fn() }));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: unknown) => unknown) =>
        selector({ reducer: { auth: { role: 'corporate', id: 42 } } }),
}));
vi.mock('@src/hooks/useDebounce', () => ({ default: <T>(value: T) => value }));
vi.mock('../../api', () => ({ getPaymentLinksList: mocks.getPaymentLinksList }));

const ROW = {
    id: 7,
    transactionId: 'PYT_TXN0007',
    referenceId: 'ref0001',
    type: 'standard',
    status: 'PENDING',
    statusLabel: 'Created',
    paymentLink: 'https://pay.example/l/7',
    amount: 1500,
    customerName: 'Acme',
    createdAt: '2026-12-08T10:00:00.000Z',
};

const lastCall = () => mocks.getPaymentLinksList.mock.calls.at(-1)?.[0];

const renderLoaded = async () => {
    const rendered = renderHook(() => useGetPaymentLinksList());
    await waitFor(() => expect(rendered.result.current.isLoading).toBe(false));
    return rendered;
};

describe('useGetPaymentLinksList', () => {
    beforeEach(() => {
        mocks.getPaymentLinksList.mockReset();
        mocks.getPaymentLinksList.mockResolvedValue({ count: 23, page: 0, limit: 10, rows: [ROW] });
    });

    it('loads the first page with no filters', async () => {
        const { result } = await renderLoaded();

        expect(lastCall()).toEqual({
            userId: 42,
            userType: 'corporate',
            page: 1,
            limit: 10,
            status: undefined,
            type: undefined,
            search: undefined,
            startDate: undefined,
            endDate: undefined,
        });
        expect(result.current.links).toEqual([ROW]);
        expect(result.current.total).toBe(23);
    });

    it('goes back to the first page whenever a filter changes', async () => {
        const { result } = await renderLoaded();

        act(() => result.current.setPage(3));
        await waitFor(() => expect(lastCall().page).toBe(3));

        act(() => result.current.changeStatusFilter('ACTIVE'));
        await waitFor(() => expect(lastCall()).toMatchObject({ page: 1, status: 'ACTIVE' }));

        act(() => result.current.setPage(2));
        act(() => result.current.changeTypeFilter('upi'));
        await waitFor(() => expect(lastCall()).toMatchObject({ page: 1, type: 'upi' }));

        act(() => result.current.setPage(2));
        act(() => result.current.changeSearch('  PYT_TXN00  '));
        await waitFor(() => expect(lastCall()).toMatchObject({ page: 1, search: 'PYT_TXN00' }));
    });

    it('sends the whole first and last day of the chosen range', async () => {
        const { result } = await renderLoaded();
        const start = dayjs('2026-12-01T15:20:00');
        const end = dayjs('2026-12-07T09:00:00');

        act(() => result.current.changeDateRange([start, end]));

        await waitFor(() =>
            expect(lastCall()).toMatchObject({
                page: 1,
                startDate: start.startOf('day').toISOString(),
                endDate: end.endOf('day').toISOString(),
            })
        );
    });

    it('keeps the rows it has when a request fails', async () => {
        const { result } = await renderLoaded();
        mocks.getPaymentLinksList.mockResolvedValueOnce(false);

        act(() => result.current.changeStatusFilter('EXPIRED'));

        await waitFor(() => expect(lastCall().status).toBe('EXPIRED'));
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.links).toEqual([ROW]);
    });

    it('ignores a slow response that a newer filter has replaced', async () => {
        let resolveSlow: (value: unknown) => void = () => {};
        mocks.getPaymentLinksList.mockReturnValueOnce(
            new Promise(resolve => {
                resolveSlow = resolve;
            })
        );
        const { result } = renderHook(() => useGetPaymentLinksList());
        const fresh = { ...ROW, id: 8, status: 'SUCCESS', statusLabel: 'Paid' };
        mocks.getPaymentLinksList.mockResolvedValueOnce({ count: 1, rows: [fresh] });

        act(() => result.current.changeStatusFilter('SUCCESS'));
        await waitFor(() => expect(result.current.links).toEqual([fresh]));

        await act(async () => {
            resolveSlow({ count: 1, rows: [ROW] });
        });

        expect(result.current.links).toEqual([fresh]);
        expect(result.current.total).toBe(1);
    });
});
