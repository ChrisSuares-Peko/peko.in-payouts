import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    getProofFile,
    recordPayment,
    rejectPayment,
    reversePayment,
    verifyPayment,
} from '../../../api/postpaid/payments';
import usePaymentActions, { verifiedMessage } from '../../../hooks/postpaid/usePaymentActions';
import { PostpaidPaymentRow } from '../../../types/postpaid/payments';

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));
vi.mock('@src/slices/apiSlice', () => ({
    showToast: vi.fn((payload: any) => ({ type: 'toast/show', payload })),
}));
vi.mock('../../../api/postpaid/payments', () => ({
    getProofFile: vi.fn(),
    verifyPayment: vi.fn(),
    recordPayment: vi.fn(),
    rejectPayment: vi.fn(),
    reversePayment: vi.fn(),
}));

const dispatch = vi.fn();
const row = { id: '31', hasProof: true } as PostpaidPaymentRow;

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(dispatch);
});

describe('usePaymentActions', () => {
    it('verifies and rejects as the admin, toasting and refetching on success', async () => {
        (verifyPayment as unknown as Mock).mockResolvedValue({
            payment: { id: '31', status: 'success' },
        });
        (rejectPayment as unknown as Mock).mockResolvedValue(false);
        const onChanged = vi.fn();
        const { result } = renderHook(() => usePaymentActions({ onChanged }));
        const body = { receivedAmount: 2373.75, valueDate: '2026-12-03', remarks: '' };

        let verified = false;
        let rejected = true;
        await act(async () => {
            verified = await result.current.verify('31', body);
            rejected = await result.current.reject('31', 'No credit found');
        });

        expect(verified).toBe(true);
        expect(rejected).toBe(false);
        expect(verifyPayment).toHaveBeenCalledWith('system_user', 9, '31', body);
        expect(rejectPayment).toHaveBeenCalledWith('system_user', 9, '31', 'No credit found');
        expect(onChanged).toHaveBeenCalledTimes(1);
        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({
                    description: 'Payment verified and applied to the bills.',
                }),
            })
        );
    });

    it('records credits and requests reversals, naming a second approval in the toast', async () => {
        (recordPayment as unknown as Mock).mockResolvedValue({
            payment: { id: '40' },
            pendingApproval: true,
        });
        (reversePayment as unknown as Mock).mockResolvedValue({
            payment: { id: '31' },
            pendingApproval: true,
        });
        const { result } = renderHook(() => usePaymentActions());
        const record = {
            corporateId: 42,
            receivedAmount: 500,
            reference: 'N123456789012',
            valueDate: '2026-12-03',
            remarks: '',
        };

        await act(async () => {
            await result.current.record(record);
            await result.current.reverse('31', 'Wrong corporate');
        });

        expect(recordPayment).toHaveBeenCalledWith('system_user', 9, record);
        expect(reversePayment).toHaveBeenCalledWith('system_user', 9, '31', 'Wrong corporate');
        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({
                    description: 'Bank credit recorded and sent to a second admin for approval.',
                }),
            })
        );
        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({
                    description: 'Reversal sent to a second admin for approval.',
                }),
            })
        );
        expect(verifiedMessage({ payment: {} as PostpaidPaymentRow, pendingApproval: true })).toBe(
            'Sent to a second admin for approval.'
        );
        expect(verifiedMessage({ payment: {} as PostpaidPaymentRow, duplicate: true })).toBe(
            'This payment was already verified.'
        );
    });

    it('opens the proof as a blob in a new tab and toasts when it is missing', async () => {
        (getProofFile as unknown as Mock)
            .mockResolvedValueOnce({ buffer: { data: [1, 2, 3] }, type: 'png' })
            .mockResolvedValueOnce(false);
        const createObjectURL = vi.fn().mockReturnValue('blob:x');
        const revokeObjectURL = vi.fn();
        Object.defineProperty(URL, 'createObjectURL', {
            value: createObjectURL,
            configurable: true,
        });
        Object.defineProperty(URL, 'revokeObjectURL', {
            value: revokeObjectURL,
            configurable: true,
        });
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        const { result } = renderHook(() => usePaymentActions());

        let ok = false;
        await act(async () => {
            ok = await result.current.openProof(row);
        });
        expect(ok).toBe(true);
        expect(getProofFile).toHaveBeenCalledWith('system_user', 9, '31');
        expect(open).toHaveBeenCalledWith('blob:x', '_blank', 'noopener,noreferrer');

        await act(async () => {
            ok = await result.current.openProof(row);
        });
        expect(ok).toBe(false);
        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({ payload: expect.objectContaining({ variant: 'error' }) })
        );
        open.mockRestore();
    });
});
