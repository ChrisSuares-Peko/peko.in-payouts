import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidApprovals } from '../../../api/postpaid/approvals';
import usePostpaidApprovals from '../../../hooks/postpaid/usePostpaidApprovals';
import { PostpaidApprovalsListPayload } from '../../../types/postpaid/approvals';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('../../../api/postpaid/approvals', () => ({
    getPostpaidApprovals: vi.fn(),
    decidePostpaidApproval: vi.fn(),
}));

const row = {
    id: '3',
    type: 'settings',
    referenceId: '0',
    payload: { tenantId: 'peko', values: { paymentDays: 5 } },
    amount: null,
    level: 1,
    status: 'pending',
    requestedBy: 9,
    approvedBy: null,
    comments: null,
    decidedAt: null,
    createdAt: '2026-11-20T00:00:00.000Z',
};

const filters: PostpaidApprovalsListPayload = {
    status: 'pending',
    type: '',
    page: 2,
    itemsPerPage: 10,
};

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
    (getPostpaidApprovals as unknown as Mock).mockResolvedValue({ data: [row], recordsTotal: 11 });
});

describe('usePostpaidApprovals', () => {
    it('asks for the page with the session admin and the filters', async () => {
        const { result } = renderHook(() => usePostpaidApprovals(filters));

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(getPostpaidApprovals).toHaveBeenCalledWith({
            userId: 9,
            userType: 'system_user',
            ...filters,
        });
        expect(result.current.tableData).toEqual([row]);
        expect(result.current.count).toBe(11);
    });

    it('empties the table when the list cannot be loaded', async () => {
        (getPostpaidApprovals as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => usePostpaidApprovals(filters));

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.tableData).toEqual([]);
        expect(result.current.count).toBe(0);
    });

    it('reloads when a filter changes', async () => {
        const { result, rerender } = renderHook(props => usePostpaidApprovals(props), {
            initialProps: filters,
        });
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        rerender({ ...filters, status: 'approved' });

        await waitFor(() => expect(getPostpaidApprovals).toHaveBeenCalledTimes(2));
        expect(getPostpaidApprovals).toHaveBeenLastCalledWith(
            expect.objectContaining({ status: 'approved' })
        );
    });
});
