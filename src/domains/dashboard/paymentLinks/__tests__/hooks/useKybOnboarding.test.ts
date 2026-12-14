import { act, renderHook } from '@testing-library/react';
import type { Mock } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useKybOnboarding } from '../../hooks/useKybOnboarding';
import type { KybOnboardingController } from '../../hooks/useKybOnboarding';
import type { KybStatus } from '../../types/kybTypes';
import { COMPLETE_DETAILS, KYB_FORM, statusOf } from '../fixtures/kyb';

const mocks = vi.hoisted(() => ({
    dispatch: vi.fn(),
    getKybStatus: vi.fn(),
    getKybForm: vi.fn(),
    saveKybStep: vi.fn(),
    uploadKybDocument: vi.fn(),
    deleteKybDocument: vi.fn(),
    submitKyb: vi.fn(),
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: unknown) => unknown) =>
        selector({ reducer: { auth: { role: 'corporate', id: 42 } } }),
    useAppDispatch: () => mocks.dispatch,
}));
vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));
vi.mock('../../api', () => ({
    getKybStatus: mocks.getKybStatus,
    getKybForm: mocks.getKybForm,
    saveKybStep: mocks.saveKybStep,
    uploadKybDocument: mocks.uploadKybDocument,
    deleteKybDocument: mocks.deleteKybDocument,
    submitKyb: mocks.submitKyb,
}));

const base = { userId: 42, userType: 'corporate' };

const file = new File(['pan'], 'pan.pdf', { type: 'application/pdf' });

const ADDRESS = { city: 'Bengaluru', pincode: '560038' };

interface ActionCase {
    name: string;
    run: (kyb: KybOnboardingController) => Promise<unknown>;
    request: () => Mock;
    payload: Record<string, unknown>;
    busyKey: string;
    message: string | null;
}

const actions: ActionCase[] = [
    {
        name: 'saveStep',
        run: kyb => kyb.saveStep('address', ADDRESS),
        request: () => mocks.saveKybStep,
        payload: { ...base, step: 'address', values: ADDRESS },
        busyKey: 'step:address',
        message: null,
    },
    {
        name: 'uploadDocument',
        run: kyb => kyb.uploadDocument('PaymentLink_Pan_Card', file),
        request: () => mocks.uploadKybDocument,
        payload: { ...base, documentName: 'PaymentLink_Pan_Card', file },
        busyKey: 'upload:PaymentLink_Pan_Card',
        message: 'Document uploaded',
    },
    {
        name: 'removeDocument',
        run: kyb => kyb.removeDocument('PaymentLink_Pan_Card'),
        request: () => mocks.deleteKybDocument,
        payload: { ...base, documentName: 'PaymentLink_Pan_Card' },
        busyKey: 'remove:PaymentLink_Pan_Card',
        message: 'Document removed',
    },
    {
        name: 'submit',
        run: kyb => kyb.submit({ cin: 'U12345MH2024PTC123456' }),
        request: () => mocks.submitKyb,
        payload: { ...base, documentDetails: { cin: 'U12345MH2024PTC123456' } },
        busyKey: 'submit',
        message: 'Onboarding submitted. Verification is in progress.',
    },
];

describe('useKybOnboarding', () => {
    beforeEach(() => {
        Object.values(mocks).forEach(mock => mock.mockReset());
    });

    it('starts out loading and keeps the status it fetches', async () => {
        const status = statusOf();
        mocks.getKybStatus.mockResolvedValue(status);
        const { result } = renderHook(() => useKybOnboarding());
        expect(result.current.statusLoading).toBe(true);

        await act(async () => {
            await result.current.fetchStatus();
        });

        expect(mocks.getKybStatus).toHaveBeenCalledWith(base);
        expect(result.current.status).toEqual(status);
        expect(result.current.statusLoading).toBe(false);
        expect(result.current.statusFailed).toBe(false);
    });

    it('marks the status as failed when it cannot be loaded, and clears that on a good retry', async () => {
        mocks.getKybStatus.mockResolvedValueOnce(false).mockResolvedValueOnce(statusOf());
        const { result } = renderHook(() => useKybOnboarding());

        await act(async () => {
            await result.current.fetchStatus();
        });
        expect(result.current.statusFailed).toBe(true);
        expect(result.current.status).toBeNull();
        expect(result.current.statusLoading).toBe(false);

        await act(async () => {
            await result.current.fetchStatus();
        });
        expect(result.current.statusFailed).toBe(false);
        expect(result.current.status).toEqual(statusOf());
    });

    it('does not load the form until asked, then keeps the one it fetches', async () => {
        mocks.getKybForm.mockResolvedValue(KYB_FORM);
        const { result } = renderHook(() => useKybOnboarding());
        expect(result.current.form).toBeNull();
        expect(result.current.formLoading).toBe(false);

        let pending!: Promise<void>;
        act(() => {
            pending = result.current.fetchForm();
        });
        expect(result.current.formLoading).toBe(true);

        await act(async () => {
            await pending;
        });

        expect(mocks.getKybForm).toHaveBeenCalledWith(base);
        expect(result.current.form).toEqual(KYB_FORM);
        expect(result.current.formLoading).toBe(false);
        expect(result.current.formFailed).toBe(false);
    });

    it('marks the form as failed when it cannot be loaded, and clears that on a good retry', async () => {
        mocks.getKybForm.mockResolvedValueOnce(false).mockResolvedValueOnce(KYB_FORM);
        const { result } = renderHook(() => useKybOnboarding());

        await act(async () => {
            await result.current.fetchForm();
        });
        expect(result.current.form).toBeNull();
        expect(result.current.formFailed).toBe(true);
        expect(result.current.formLoading).toBe(false);

        await act(async () => {
            await result.current.fetchForm();
        });
        expect(result.current.formFailed).toBe(false);
        expect(result.current.form).toEqual(KYB_FORM);
    });

    it.each(actions)(
        '$name is busy while it runs, then keeps the new status',
        async ({ run, request, payload, busyKey }) => {
            const next = statusOf({ businessType: 'PRIVATE_LIMITED', details: COMPLETE_DETAILS });
            let resolve!: (value: KybStatus) => void;
            request().mockReturnValue(
                new Promise<KybStatus>(settle => {
                    resolve = settle;
                })
            );
            const { result } = renderHook(() => useKybOnboarding());

            let pending!: Promise<unknown>;
            act(() => {
                pending = run(result.current);
            });
            expect(result.current.busyKey).toBe(busyKey);

            await act(async () => {
                resolve(next);
                await pending;
            });

            expect(request()).toHaveBeenCalledWith(payload);
            expect(result.current.status).toEqual(next);
            expect(result.current.busyKey).toBeNull();
        }
    );

    it.each(actions.filter(action => action.message !== null))(
        '$name confirms what it did',
        async ({ run, request, message }) => {
            request().mockResolvedValue(statusOf());
            const { result } = renderHook(() => useKybOnboarding());

            await act(async () => {
                await run(result.current);
            });

            expect(mocks.dispatch).toHaveBeenCalledTimes(1);
            expect(mocks.dispatch).toHaveBeenCalledWith({
                type: 'api/showToast',
                payload: { variant: 'success', description: message },
            });
        }
    );

    it('moves on from a saved step without a toast', async () => {
        mocks.saveKybStep.mockResolvedValue(statusOf());
        const { result } = renderHook(() => useKybOnboarding());

        await act(async () => {
            await result.current.saveStep('address', ADDRESS);
        });

        expect(mocks.dispatch).not.toHaveBeenCalled();
    });

    it.each(actions)(
        '$name keeps the current status and shows nothing when the request fails',
        async ({ run, request }) => {
            request().mockResolvedValue(false);
            const { result } = renderHook(() => useKybOnboarding());

            let response: unknown;
            await act(async () => {
                response = await run(result.current);
            });

            expect(response).toBe(false);
            expect(result.current.status).toBeNull();
            expect(result.current.busyKey).toBeNull();
            expect(mocks.dispatch).not.toHaveBeenCalled();
        }
    );

    it('releases the busy state when a request throws', async () => {
        mocks.submitKyb.mockRejectedValue(new Error('network down'));
        const { result } = renderHook(() => useKybOnboarding());

        await act(async () => {
            await expect(result.current.submit({})).rejects.toThrow('network down');
        });

        expect(result.current.busyKey).toBeNull();
        expect(mocks.dispatch).not.toHaveBeenCalled();
    });
});
