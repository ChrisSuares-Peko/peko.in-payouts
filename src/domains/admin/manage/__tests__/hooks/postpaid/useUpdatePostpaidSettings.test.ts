import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { updatePostpaidSettings } from '../../../api/postpaid/settings';
import useUpdatePostpaidSettings from '../../../hooks/postpaid/useUpdatePostpaidSettings';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: vi.fn((payload: any) => ({ type: 'toast/show', payload })),
}));

vi.mock('../../../api/postpaid/settings', () => ({
    getPostpaidSettings: vi.fn(),
    updatePostpaidSettings: vi.fn(),
}));

const mockDispatch = vi.fn();

const formValues = {
    paymentDays: '5',
    graceDays: '7',
    retryDays: ['3', '1'],
    eligibleServices: ['gift-card'],
    approvalLimit: '100000',
    lateFee: '',
    paymentMethods: ['autopay', 'bankTransfer'],
    bankAccountName: '',
    bankAccountNumber: '',
    bankIfsc: '',
    bankName: '',
    bankBranch: '',
    bankLedgerAccount: null,
    serviceLimits: [],
    newAccountDays: '',
    newAccountShare: '',
};

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(mockDispatch);
    (updatePostpaidSettings as unknown as Mock).mockResolvedValue({
        approvalId: '12',
        status: 'pending',
    });
});

describe('useUpdatePostpaidSettings', () => {
    it('sends the converted payload and reports the approval', async () => {
        const onSaved = vi.fn();
        const { result } = renderHook(() => useUpdatePostpaidSettings({ onSaved }));

        let saved: boolean | undefined;
        await act(async () => {
            saved = await result.current.saveSettings(formValues);
        });

        expect(saved).toBe(true);
        expect(updatePostpaidSettings).toHaveBeenCalledWith('system_user', 9, {
            paymentDays: 5,
            graceDays: 7,
            retryDays: [],
            eligibleServices: ['gift-card'],
            approvalLimit: 100000,
            lateFee: null,
            paymentMethods: ['bankTransfer'],
            bankAccount: null,
            serviceLimits: { services: {}, newAccount: null },
        });
        expect(mockDispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({
                    variant: 'success',
                    description: expect.stringContaining('#12'),
                }),
            })
        );
        expect(onSaved).toHaveBeenCalledWith('12');
        expect(result.current.isSaving).toBe(false);
    });

    it('returns false and shows no success toast when the request is refused', async () => {
        (updatePostpaidSettings as unknown as Mock).mockResolvedValue(false);
        const onSaved = vi.fn();
        const { result } = renderHook(() => useUpdatePostpaidSettings({ onSaved }));

        let saved: boolean | undefined;
        await act(async () => {
            saved = await result.current.saveSettings(formValues);
        });

        expect(saved).toBe(false);
        expect(mockDispatch).not.toHaveBeenCalled();
        expect(onSaved).not.toHaveBeenCalled();
    });
});
