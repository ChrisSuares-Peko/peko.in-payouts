import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import usePaymentLinkListFilters from '../../hooks/usePaymentLinkListFilters';

const mocks = vi.hoisted(() => ({ getPaymentLinkListFilters: vi.fn() }));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: unknown) => unknown) =>
        selector({ reducer: { auth: { role: 'corporate', id: 42 } } }),
}));
vi.mock('../../api', () => ({ getPaymentLinkListFilters: mocks.getPaymentLinkListFilters }));

describe('usePaymentLinkListFilters', () => {
    beforeEach(() => {
        mocks.getPaymentLinkListFilters.mockReset();
    });

    it('starts loading, then serves the status and type options from the server', async () => {
        mocks.getPaymentLinkListFilters.mockResolvedValue({
            statuses: [{ value: 'ACTIVE', label: 'Active', extra: 'ignored' }],
            types: [{ value: 'upi', label: 'UPI' }],
        });

        const { result } = renderHook(() => usePaymentLinkListFilters());

        expect(result.current.filtersLoading).toBe(true);
        await waitFor(() => expect(result.current.filtersLoading).toBe(false));
        expect(mocks.getPaymentLinkListFilters).toHaveBeenCalledWith({
            userId: 42,
            userType: 'corporate',
        });
        expect(result.current.statusOptions).toEqual([{ value: 'ACTIVE', label: 'Active' }]);
        expect(result.current.typeOptions).toEqual([{ value: 'upi', label: 'UPI' }]);
    });

    it('keeps empty options when the request fails or the lists are malformed', async () => {
        mocks.getPaymentLinkListFilters.mockResolvedValueOnce(false);
        const failed = renderHook(() => usePaymentLinkListFilters());
        await waitFor(() => expect(failed.result.current.filtersLoading).toBe(false));
        expect(failed.result.current.statusOptions).toEqual([]);
        expect(failed.result.current.typeOptions).toEqual([]);

        mocks.getPaymentLinkListFilters.mockResolvedValueOnce({ statuses: null, types: 'upi' });
        const malformed = renderHook(() => usePaymentLinkListFilters());
        await waitFor(() => expect(malformed.result.current.filtersLoading).toBe(false));
        expect(malformed.result.current.statusOptions).toEqual([]);
        expect(malformed.result.current.typeOptions).toEqual([]);
    });
});
