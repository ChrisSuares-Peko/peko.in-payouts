import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { freezeAccount, requestLimitChange, unfreezeAccount } from '../../../api/postpaid/accounts';
import useAccountActions from '../../../hooks/postpaid/useAccountActions';

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));
vi.mock('@src/slices/apiSlice', () => ({
    showToast: vi.fn((payload: any) => ({ type: 'toast/show', payload })),
}));
vi.mock('../../../api/postpaid/accounts', () => ({
    freezeAccount: vi.fn(),
    unfreezeAccount: vi.fn(),
    requestLimitChange: vi.fn(),
}));

const dispatch = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(dispatch);
});

describe('useAccountActions', () => {
    it('pauses, unpauses and requests a limit change as the admin, refetching on success', async () => {
        (freezeAccount as unknown as Mock).mockResolvedValue({ id: '7', status: 'frozen' });
        (unfreezeAccount as unknown as Mock).mockResolvedValue(false);
        (requestLimitChange as unknown as Mock).mockResolvedValue({
            approvalId: '55',
            status: 'pending',
        });
        const onChanged = vi.fn();
        const { result } = renderHook(() => useAccountActions({ onChanged }));

        const outcomes: boolean[] = [];
        await act(async () => {
            outcomes.push(await result.current.freeze('7', 'Misuse'));
            outcomes.push(await result.current.unfreeze('7', 'Cleared'));
            outcomes.push(
                await result.current.requestLimitChange('7', { creditLimit: 75000, remarks: '' })
            );
        });

        expect(outcomes).toEqual([true, false, true]);
        expect(freezeAccount).toHaveBeenCalledWith('system_user', 9, '7', 'Misuse');
        expect(unfreezeAccount).toHaveBeenCalledWith('system_user', 9, '7', 'Cleared');
        expect(requestLimitChange).toHaveBeenCalledWith('system_user', 9, '7', {
            creditLimit: 75000,
            remarks: '',
        });
        expect(onChanged).toHaveBeenCalledTimes(2);
        expect(dispatch).toHaveBeenCalledTimes(2);
        expect(result.current.isBusy).toBe(false);
    });
});
