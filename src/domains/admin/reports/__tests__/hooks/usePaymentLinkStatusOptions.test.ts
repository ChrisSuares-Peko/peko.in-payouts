import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { getPaymentLinkStatusOptionsApi } from '../../api/paymentLinks';
import usePaymentLinkStatusOptions from '../../hooks/usePaymentLinkStatusOptions';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: any) => unknown) =>
        selector({ reducer: { auth: { id: 5, role: 'system_user' } } }),
}));
vi.mock('../../api/paymentLinks', () => ({ getPaymentLinkStatusOptionsApi: vi.fn() }));

describe('usePaymentLinkStatusOptions', () => {
    beforeEach(() => vi.clearAllMocks());

    it('is loading until the backend answers', () => {
        (getPaymentLinkStatusOptionsApi as Mock).mockReturnValue(new Promise(() => {}));

        const { result } = renderHook(() => usePaymentLinkStatusOptions());

        expect(result.current.statusOptionsLoading).toBe(true);
        expect(result.current.statusOptions).toEqual([]);
    });

    it('offers the status choices the backend serves', async () => {
        (getPaymentLinkStatusOptionsApi as Mock).mockResolvedValue([
            { value: 'pending', label: 'Pending' },
            { value: 'partially_paid', label: 'Partially paid' },
        ]);

        const { result } = renderHook(() => usePaymentLinkStatusOptions());

        await waitFor(() => expect(result.current.statusOptionsLoading).toBe(false));
        expect(getPaymentLinkStatusOptionsApi).toHaveBeenCalledWith({
            userId: 5,
            userType: 'system_user',
        });
        expect(result.current.statusOptions).toEqual([
            { value: 'pending', label: 'Pending' },
            { value: 'partially_paid', label: 'Partially paid' },
        ]);
    });

    it('offers no choices when the request fails', async () => {
        (getPaymentLinkStatusOptionsApi as Mock).mockResolvedValue(false);

        const { result } = renderHook(() => usePaymentLinkStatusOptions());

        await waitFor(() => expect(result.current.statusOptionsLoading).toBe(false));
        expect(result.current.statusOptions).toEqual([]);
    });
});
