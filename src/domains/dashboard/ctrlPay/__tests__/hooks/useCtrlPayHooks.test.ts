import { act, renderHook, waitFor } from '@testing-library/react';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { CtrlPayRequestError } from '../../api/errors';
import { useCtrlPayMutation } from '../../hooks/useCtrlPayMutation';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import { GENERIC_ERROR_MESSAGE } from '../../utils/constants';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
}));

const dispatch = vi.fn();

beforeEach(() => {
    dispatch.mockReset();
    (useAppDispatch as unknown as Mock).mockReturnValue(dispatch);
});

describe('useCtrlPayResource', () => {
    it('shows loading for the first fetch only and refreshes in place', async () => {
        let value = 1;
        const fetcher = vi.fn(() => Promise.resolve(value));
        const { result } = renderHook(() => useCtrlPayResource(fetcher));

        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.data).toBe(1));
        expect(result.current.isLoading).toBe(false);

        value = 2;
        act(() => {
            result.current.refresh();
        });
        expect(result.current.isLoading).toBe(false);
        await waitFor(() => expect(result.current.data).toBe(2));
    });

    it('keeps the newest response when an older one resolves later', async () => {
        const pending: ((value: string) => void)[] = [];
        const first = () => new Promise<string>(resolve => pending.push(resolve));
        const second = () => new Promise<string>(resolve => pending.push(resolve));
        const { result, rerender } = renderHook(({ fetcher }) => useCtrlPayResource(fetcher), {
            initialProps: { fetcher: first },
        });

        rerender({ fetcher: second });
        await act(async () => {
            pending[1]('newest');
        });
        await act(async () => {
            pending[0]('stale');
        });

        expect(result.current.data).toBe('newest');
        expect(result.current.isLoading).toBe(false);
    });

    it('shows loading again while a failed fetch is retried', async () => {
        const fetcher = vi
            .fn()
            .mockRejectedValueOnce(new Error('offline'))
            .mockResolvedValueOnce('loaded');
        const { result } = renderHook(() => useCtrlPayResource(fetcher));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.data).toBeNull();

        act(() => {
            result.current.retry();
        });
        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.data).toBe('loaded'));
        expect(result.current.isLoading).toBe(false);
    });

    it('settles with no data and the generic toast when the fetch fails', async () => {
        const failing = () => Promise.reject(new Error('socket hang up'));
        const { result } = renderHook(() => useCtrlPayResource(failing));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.data).toBeNull();
        expect(dispatch).toHaveBeenCalledWith(
            showToast({ variant: 'error', description: GENERIC_ERROR_MESSAGE })
        );
    });
});

describe('useCtrlPayMutation', () => {
    it('toasts the success message and reports success', async () => {
        const { result } = renderHook(() => useCtrlPayMutation());
        let outcome = false;
        await act(async () => {
            outcome = await result.current.run(() => Promise.resolve(), 'Bank account whitelisted');
        });

        expect(outcome).toBe(true);
        expect(result.current.isSubmitting).toBe(false);
        expect(dispatch).toHaveBeenCalledWith(
            showToast({ variant: 'success', description: 'Bank account whitelisted' })
        );
    });

    it('shows user-actionable errors as they are and hides everything else', async () => {
        const { result } = renderHook(() => useCtrlPayMutation());
        let outcomes: boolean[] = [];
        await act(async () => {
            outcomes = [
                await result.current.run(
                    () =>
                        Promise.reject(
                            new CtrlPayRequestError('This account is already whitelisted.')
                        ),
                    'unused'
                ),
                await result.current.run(
                    () => Promise.reject(new Error('Request failed with status code 500')),
                    'unused'
                ),
            ];
        });

        expect(outcomes).toEqual([false, false]);
        expect(dispatch).toHaveBeenNthCalledWith(
            1,
            showToast({ variant: 'error', description: 'This account is already whitelisted.' })
        );
        expect(dispatch).toHaveBeenNthCalledWith(
            2,
            showToast({ variant: 'error', description: GENERIC_ERROR_MESSAGE })
        );
    });
});

describe('errors the server already announced', () => {
    const announced = () =>
        Promise.reject(
            new CtrlPayRequestError('This bank account is already whitelisted.', {
                notified: true,
                status: 409,
            })
        );

    it('are not toasted a second time by a resource', async () => {
        const { result } = renderHook(() => useCtrlPayResource(announced));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(dispatch).not.toHaveBeenCalled();
    });

    it('are not toasted a second time by a mutation', async () => {
        const { result } = renderHook(() => useCtrlPayMutation());
        let outcome = true;
        await act(async () => {
            outcome = await result.current.run(announced, 'unused');
        });

        expect(outcome).toBe(false);
        expect(dispatch).not.toHaveBeenCalled();
    });
});
