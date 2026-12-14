import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { firstIncompleteStep } from '../../utils/entry';
import { application, filledDraft } from '../fixtures/application';

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));
vi.mock('../../api/postpaidApi', () => ({
    getPostpaidSummary: vi.fn(),
    getPostpaidApplication: vi.fn(),
}));

type Module = typeof import('../../hooks/usePostpaidSummary');

const POSTPAID = [{ label: 'Postpaid', hasAccess: true }];

let auth: Record<string, unknown>;
let services: unknown[];
let getPostpaidSummary: Mock;
let getPostpaidApplication: Mock;
let summaryModule: Module;

const loadModules = async () => {
    vi.resetModules();
    vi.clearAllMocks();
    const store = await import('@src/hooks/store');
    (store.useAppSelector as unknown as Mock).mockImplementation(
        (selector: (state: unknown) => unknown) =>
            selector({ reducer: { auth, services: { services: { data: services } } } })
    );
    const api = await import('../../api/postpaidApi');
    getPostpaidSummary = api.getPostpaidSummary as unknown as Mock;
    getPostpaidApplication = api.getPostpaidApplication as unknown as Mock;
    getPostpaidSummary.mockReset();
    getPostpaidApplication.mockReset();
    summaryModule = await import('../../hooks/usePostpaidSummary');
};

beforeEach(async () => {
    auth = { role: 'corporate', id: 11, subCorporateId: 0 };
    services = POSTPAID;
    await loadModules();
});

afterEach(() => vi.restoreAllMocks());

describe('usePostpaidSummary', () => {
    it('makes one request for every subscriber', async () => {
        getPostpaidSummary.mockResolvedValue({ state: 'draft' });

        const { result } = renderHook(() => [summaryModule.default(), summaryModule.default()]);

        await waitFor(() => expect(result.current[0].status).toBe('ready'));
        expect(result.current[1].summary).toEqual({ state: 'draft' });
        expect(getPostpaidSummary).toHaveBeenCalledTimes(1);
        expect(getPostpaidSummary).toHaveBeenCalledWith({ userType: 'corporate', userId: 11 });
    });

    it('reuses a summary younger than 60 seconds on a remount', async () => {
        getPostpaidSummary.mockResolvedValue({ state: 'draft' });
        const first = renderHook(() => summaryModule.default());
        await waitFor(() => expect(first.result.current.status).toBe('ready'));
        first.unmount();

        const second = renderHook(() => summaryModule.default());

        expect(second.result.current.summary).toEqual({ state: 'draft' });
        expect(getPostpaidSummary).toHaveBeenCalledTimes(1);
    });

    it('asks again on window focus once the summary is older than 60 seconds', async () => {
        getPostpaidSummary.mockResolvedValue({ state: 'draft' });
        const { result } = renderHook(() => summaryModule.default());
        await waitFor(() => expect(result.current.status).toBe('ready'));
        const now = Date.now();
        vi.spyOn(Date, 'now').mockReturnValue(now + 61 * 1000);

        act(() => {
            window.dispatchEvent(new Event('focus'));
        });

        await waitFor(() => expect(getPostpaidSummary).toHaveBeenCalledTimes(2));
    });

    it('answers hidden without a request when the session lacks Postpaid', async () => {
        services = [{ label: 'Payroll', hasAccess: true }];
        await loadModules();

        const { result } = renderHook(() => summaryModule.default());

        expect(result.current).toMatchObject({ status: 'ready', summary: { state: 'hidden' } });
        expect(getPostpaidSummary).not.toHaveBeenCalled();
    });

    it('answers hidden without a request for an admin session', async () => {
        auth = { role: 'system_user', id: 4 };
        await loadModules();

        const { result } = renderHook(() => summaryModule.default());

        expect(result.current.summary).toEqual({ state: 'hidden' });
        expect(getPostpaidSummary).not.toHaveBeenCalled();
    });

    it('reports an error only when there is nothing to show', async () => {
        getPostpaidSummary.mockResolvedValue(false);

        const { result } = renderHook(() => summaryModule.default());

        await waitFor(() => expect(result.current.status).toBe('error'));
        expect(result.current.summary).toBeNull();
    });

    it('keeps the earlier summary when a refresh fails, and refreshes past the cache', async () => {
        getPostpaidSummary.mockResolvedValueOnce({ state: 'draft' }).mockResolvedValueOnce(false);
        const { result } = renderHook(() => summaryModule.default());
        await waitFor(() => expect(result.current.status).toBe('ready'));

        await act(async () => {
            await summaryModule.refreshPostpaidSummary();
        });

        expect(getPostpaidSummary).toHaveBeenCalledTimes(2);
        expect(result.current).toMatchObject({ status: 'ready', summary: { state: 'draft' } });
    });

    it('keeps the summary while the services list reloads', async () => {
        getPostpaidSummary.mockResolvedValue({ state: 'draft' });
        const { result, rerender } = renderHook(() => summaryModule.default());
        await waitFor(() => expect(result.current.status).toBe('ready'));

        services = [];
        rerender();
        expect(result.current.summary).toEqual({ state: 'hidden' });

        services = POSTPAID;
        rerender();

        expect(result.current.summary).toEqual({ state: 'draft' });
        expect(getPostpaidSummary).toHaveBeenCalledTimes(1);
    });

    it('drops the summary when the session user changes', async () => {
        getPostpaidSummary
            .mockResolvedValueOnce({ state: 'draft' })
            .mockResolvedValueOnce({ state: 'inReview' });
        const { result, rerender } = renderHook(() => summaryModule.default());
        await waitFor(() => expect(result.current.summary).toEqual({ state: 'draft' }));

        auth = { role: 'corporate', id: 12, subCorporateId: 0 };
        rerender();

        await waitFor(() => expect(result.current.summary).toEqual({ state: 'inReview' }));
        expect(getPostpaidSummary).toHaveBeenLastCalledWith({ userType: 'corporate', userId: 12 });
    });

    it('adds the next apply step to a draft from a silent application read', async () => {
        const draft = { state: 'draft', application: { id: 5, status: 'draft' } };
        getPostpaidSummary.mockResolvedValue(draft);
        getPostpaidApplication.mockResolvedValue({ application: filledDraft() });

        const { result } = renderHook(() => summaryModule.default());

        await waitFor(() => expect(result.current.status).toBe('ready'));
        expect(getPostpaidApplication).toHaveBeenCalledWith(
            { userType: 'corporate', userId: 11 },
            true
        );
        expect(result.current.summary?.application?.nextStep).toBe(
            firstIncompleteStep(filledDraft())
        );
    });

    it('shows a draft without steps when the application read fails', async () => {
        getPostpaidSummary.mockResolvedValue({ state: 'draft', application: { id: 5 } });
        getPostpaidApplication.mockResolvedValue(false);

        const { result } = renderHook(() => summaryModule.default());

        await waitFor(() => expect(result.current.status).toBe('ready'));
        expect(result.current.summary?.application?.nextStep).toBeUndefined();
    });

    it('reads the application only for a draft', async () => {
        getPostpaidSummary.mockResolvedValue({ state: 'inReview', application: { id: 5 } });
        getPostpaidApplication.mockResolvedValue({ application: application() });

        const { result } = renderHook(() => summaryModule.default());

        await waitFor(() => expect(result.current.status).toBe('ready'));
        expect(getPostpaidApplication).not.toHaveBeenCalled();
    });
});
