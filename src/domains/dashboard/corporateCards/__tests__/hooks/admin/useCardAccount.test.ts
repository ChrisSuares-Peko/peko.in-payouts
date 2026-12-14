import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';

import { setCardAccount } from '../../../../Reports/accountingExport/api/accountingExport';
import { useCardAccount } from '../../../hooks/admin/useCardAccount';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
    useAppSelector: vi.fn(),
}));
vi.mock('../../../../Reports/accountingExport/api/accountingExport', () => ({
    setCardAccount: vi.fn(),
}));

const payload = { userId: 1, userType: 'corporate' };

describe('useCardAccount', () => {
    const dispatch = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        (useAppDispatch as any).mockReturnValue(dispatch);
    });

    it('saves the selection, toasts and refreshes the overview', async () => {
        (setCardAccount as any).mockResolvedValue({
            cardAccount: { id: '1150', name: 'Peko Corporate Card' },
        });
        const onSaved = vi.fn().mockResolvedValue(undefined);
        const { result } = renderHook(() =>
            useCardAccount({ payload, slug: 'zoho-books', onSaved })
        );

        let ok = false;
        await act(async () => {
            ok = await result.current.save({ create: { name: 'Peko Corporate Card' } });
        });

        expect(ok).toBe(true);
        expect(setCardAccount).toHaveBeenCalledWith(payload, 'zoho-books', {
            create: { name: 'Peko Corporate Card' },
        });
        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({ payload: expect.objectContaining({ variant: 'success' }) })
        );
        expect(onSaved).toHaveBeenCalled();
        expect(result.current.saving).toBe(false);
    });

    it('stays busy until the overview and listing have refreshed', async () => {
        (setCardAccount as any).mockResolvedValue({
            cardAccount: { id: '1150', name: 'Peko Corporate Card' },
        });
        let release: () => void = () => {};
        const onSaved = vi.fn(
            () =>
                new Promise<void>(resolve => {
                    release = resolve;
                })
        );
        const { result } = renderHook(() =>
            useCardAccount({ payload, slug: 'zoho-books', onSaved })
        );

        let pending: Promise<boolean> | undefined;
        act(() => {
            pending = result.current.save({ accountId: '1150' });
        });
        await waitFor(() => expect(onSaved).toHaveBeenCalled());
        expect(result.current.saving).toBe(true);

        await act(async () => {
            release();
            await pending;
        });
        expect(result.current.saving).toBe(false);
    });

    it('reports a failed save without refreshing and does nothing without a provider', async () => {
        (setCardAccount as any).mockResolvedValue(false);
        const onSaved = vi.fn();
        const { result } = renderHook(() =>
            useCardAccount({ payload, slug: 'zoho-books', onSaved })
        );

        let ok = true;
        await act(async () => {
            ok = await result.current.save({ accountId: '1150' });
        });
        expect(ok).toBe(false);
        expect(onSaved).not.toHaveBeenCalled();
        expect(dispatch).not.toHaveBeenCalled();

        const noProvider = renderHook(() => useCardAccount({ payload, slug: null, onSaved }));
        await act(async () => {
            ok = await noProvider.result.current.save({ accountId: '1150' });
        });
        expect(ok).toBe(false);
        expect(setCardAccount).toHaveBeenCalledTimes(1);
    });
});
