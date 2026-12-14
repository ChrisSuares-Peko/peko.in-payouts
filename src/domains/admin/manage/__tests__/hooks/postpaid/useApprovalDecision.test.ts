import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { decidePostpaidApproval } from '../../../api/postpaid/approvals';
import useApprovalDecision from '../../../hooks/postpaid/useApprovalDecision';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: vi.fn((payload: any) => ({ type: 'toast/show', payload })),
}));

vi.mock('../../../api/postpaid/approvals', () => ({
    getPostpaidApprovals: vi.fn(),
    decidePostpaidApproval: vi.fn(),
}));

const mockDispatch = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 4 } } })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(mockDispatch);
    (decidePostpaidApproval as unknown as Mock).mockResolvedValue({
        approvalId: '3',
        status: 'approved',
        applied: { settings: { id: '1' } },
    });
});

describe('useApprovalDecision', () => {
    it('approves with the comment, toasts and refreshes', async () => {
        const onDecided = vi.fn();
        const { result } = renderHook(() => useApprovalDecision({ onDecided }));

        let decided: boolean | undefined;
        await act(async () => {
            decided = await result.current.decide('3', 'approve', 'ok');
        });

        expect(decided).toBe(true);
        expect(decidePostpaidApproval).toHaveBeenCalledWith('system_user', 4, '3', 'approve', 'ok');
        expect(mockDispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({
                    variant: 'success',
                    description: 'Change #3 approved and applied.',
                }),
            })
        );
        expect(onDecided).toHaveBeenCalledTimes(1);
    });

    it('rejects without a comment', async () => {
        (decidePostpaidApproval as unknown as Mock).mockResolvedValue({
            approvalId: '3',
            status: 'rejected',
        });
        const { result } = renderHook(() => useApprovalDecision());

        await act(async () => {
            await result.current.decide('3', 'reject');
        });

        expect(decidePostpaidApproval).toHaveBeenCalledWith(
            'system_user',
            4,
            '3',
            'reject',
            undefined
        );
        expect(mockDispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({ description: 'Change #3 rejected.' }),
            })
        );
    });

    it('returns false and stays quiet when the server refuses', async () => {
        (decidePostpaidApproval as unknown as Mock).mockResolvedValue(false);
        const onDecided = vi.fn();
        const { result } = renderHook(() => useApprovalDecision({ onDecided }));

        let decided: boolean | undefined;
        await act(async () => {
            decided = await result.current.decide('3', 'approve');
        });

        expect(decided).toBe(false);
        expect(mockDispatch).not.toHaveBeenCalled();
        expect(onDecided).not.toHaveBeenCalled();
        expect(result.current.isDeciding).toBe(false);
    });
});
