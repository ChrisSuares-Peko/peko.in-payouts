import { act, renderHook, waitFor } from '@testing-library/react';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import {
    getActiveSessions,
    revokeActiveSession,
    revokeOtherActiveSessions,
} from '../../../api/activeSessions';
import useActiveSessions from '../../../hooks/security/useActiveSessions';
import { ActiveSession } from '../../../types/activeSessions';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));
vi.mock('../../../api/activeSessions', () => ({
    getActiveSessions: vi.fn(),
    revokeActiveSession: vi.fn(),
    revokeOtherActiveSessions: vi.fn(),
}));

const session = (overrides: Partial<ActiveSession>): ActiveSession => ({
    id: 'login',
    isCurrent: false,
    device: 'Desktop',
    browser: 'Chrome',
    os: 'OS X',
    ip: '10.0.0.1',
    method: 'password',
    loginAt: '2026-12-04T10:00:00.000Z',
    lastRefreshedAt: '2026-12-04T10:00:00.000Z',
    userType: 'owner',
    userName: '100000909',
    ...overrides,
});

const CURRENT = session({ id: 'current', isCurrent: true });
const LAPTOP = session({ id: 'laptop', browser: 'Firefox', os: 'Windows' });
const PHONE = session({ id: 'phone', device: 'Mobile browser', browser: 'Safari', os: 'iOS' });

const ok = <T>(message: string, data: T) => ({ status: true, message, data, responseCode: '000' });

const ids = (sessions: ActiveSession[]) => sessions.map(item => item.id);

const deferred = <T>() => {
    let resolve: (value: T) => void = () => {};
    const promise = new Promise<T>(done => {
        resolve = done;
    });
    return { promise, resolve };
};

const renderLoaded = async () => {
    const rendered = renderHook(() => useActiveSessions());
    await waitFor(() => expect(rendered.result.current.isLoading).toBe(false));
    return rendered;
};

beforeEach(() => {
    vi.resetAllMocks();
    (getActiveSessions as Mock).mockResolvedValue([CURRENT, LAPTOP, PHONE]);
});

describe('useActiveSessions', () => {
    it('loads the sessions behind a skeleton', async () => {
        const { result } = renderHook(() => useActiveSessions());

        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(ids(result.current.sessions)).toEqual(['current', 'laptop', 'phone']);
        expect(result.current.loadFailed).toBe(false);
    });

    it('reports a failed first load and recovers when asked to reload', async () => {
        (getActiveSessions as Mock).mockResolvedValueOnce(false);
        const { result } = await renderLoaded();

        expect(result.current.loadFailed).toBe(true);
        expect(result.current.sessions).toEqual([]);

        await act(() => result.current.reload());

        expect(result.current.loadFailed).toBe(false);
        expect(ids(result.current.sessions)).toEqual(['current', 'laptop', 'phone']);
    });

    it('logs a session out and refreshes the list in place, without the skeleton', async () => {
        (revokeActiveSession as Mock).mockResolvedValue(ok('Session logged out successfully', {}));
        const { result } = await renderLoaded();
        const refresh = deferred<ActiveSession[]>();
        (getActiveSessions as Mock).mockReturnValue(refresh.promise);

        let pending: Promise<void> = Promise.resolve();
        await act(async () => {
            pending = result.current.revokeSession('laptop');
        });

        expect(getActiveSessions).toHaveBeenCalledTimes(2);
        expect(ids(result.current.sessions)).toEqual(['current', 'phone']);
        expect(result.current.isLoading).toBe(false);
        expect(result.current.isRevoking).toBe(true);

        await act(async () => {
            refresh.resolve([CURRENT, PHONE]);
            await pending;
        });

        expect(revokeActiveSession).toHaveBeenCalledWith('laptop');
        expect(ids(result.current.sessions)).toEqual(['current', 'phone']);
        expect(mockDispatch).toHaveBeenCalledWith(
            showToast({ variant: 'success', description: 'Session logged out successfully' })
        );
        expect(result.current.isLoading).toBe(false);
        expect(result.current.isRevoking).toBe(false);
    });

    it('drops the logged-out session even when the refresh after it fails', async () => {
        (revokeActiveSession as Mock).mockResolvedValue(ok('Session logged out successfully', {}));
        const { result } = await renderLoaded();
        (getActiveSessions as Mock).mockResolvedValue(false);

        await act(() => result.current.revokeSession('laptop'));

        expect(ids(result.current.sessions)).toEqual(['current', 'phone']);
        expect(result.current.loadFailed).toBe(false);
    });

    it('reloads the list after a failed logout to show what is really there', async () => {
        (revokeActiveSession as Mock).mockResolvedValue(false);
        const { result } = await renderLoaded();
        (getActiveSessions as Mock).mockResolvedValue([CURRENT, PHONE]);

        await act(() => result.current.revokeSession('laptop'));

        expect(mockDispatch).not.toHaveBeenCalled();
        expect(ids(result.current.sessions)).toEqual(['current', 'phone']);
    });

    it('keeps a session whose logout failed, and claims no success', async () => {
        (revokeActiveSession as Mock).mockResolvedValue(false);
        const { result } = await renderLoaded();
        (getActiveSessions as Mock).mockResolvedValue(false);

        await act(() => result.current.revokeSession('laptop'));

        expect(mockDispatch).not.toHaveBeenCalled();
        expect(getActiveSessions).toHaveBeenCalledTimes(2);
        expect(ids(result.current.sessions)).toEqual(['current', 'laptop', 'phone']);
        expect(result.current.loadFailed).toBe(false);
    });

    it('keeps the confirm button busy, and the list unchanged, until the logout has finished', async () => {
        const logout = deferred<unknown>();
        (revokeActiveSession as Mock).mockReturnValue(logout.promise);
        const { result } = await renderLoaded();
        (getActiveSessions as Mock).mockResolvedValue([CURRENT, PHONE]);

        let pending: Promise<void> = Promise.resolve();
        await act(async () => {
            pending = result.current.revokeSession('laptop');
        });

        expect(result.current.isRevoking).toBe(true);
        expect(ids(result.current.sessions)).toEqual(['current', 'laptop', 'phone']);

        await act(async () => {
            logout.resolve(ok('Session logged out successfully', {}));
            await pending;
        });

        expect(result.current.isRevoking).toBe(false);
    });

    it('logs out every other session and refreshes in place, without the skeleton', async () => {
        (revokeOtherActiveSessions as Mock).mockResolvedValue(
            ok('All other sessions logged out successfully', { count: 2 })
        );
        const { result } = await renderLoaded();
        const refresh = deferred<ActiveSession[]>();
        (getActiveSessions as Mock).mockReturnValue(refresh.promise);

        let pending: Promise<void> = Promise.resolve();
        await act(async () => {
            pending = result.current.revokeOtherSessions();
        });

        expect(getActiveSessions).toHaveBeenCalledTimes(2);
        expect(ids(result.current.sessions)).toEqual(['current']);
        expect(result.current.isLoading).toBe(false);
        expect(result.current.isRevoking).toBe(true);

        await act(async () => {
            refresh.resolve([CURRENT]);
            await pending;
        });

        expect(ids(result.current.sessions)).toEqual(['current']);
        expect(mockDispatch).toHaveBeenCalledWith(
            showToast({
                variant: 'success',
                description: 'All other sessions logged out successfully',
            })
        );
        expect(result.current.isLoading).toBe(false);
        expect(result.current.isRevoking).toBe(false);
    });

    it('drops every other session even when the refresh after it fails', async () => {
        (revokeOtherActiveSessions as Mock).mockResolvedValue(
            ok('All other sessions logged out successfully', { count: 2 })
        );
        const { result } = await renderLoaded();
        (getActiveSessions as Mock).mockResolvedValue(false);

        await act(() => result.current.revokeOtherSessions());

        expect(ids(result.current.sessions)).toEqual(['current']);
        expect(result.current.loadFailed).toBe(false);
    });

    it('keeps the other sessions when logging them out fails', async () => {
        (revokeOtherActiveSessions as Mock).mockResolvedValue(false);
        const { result } = await renderLoaded();
        (getActiveSessions as Mock).mockResolvedValue(false);

        await act(() => result.current.revokeOtherSessions());

        expect(mockDispatch).not.toHaveBeenCalled();
        expect(ids(result.current.sessions)).toEqual(['current', 'laptop', 'phone']);
    });

    it('reloads the list after logging out the other sessions fails part way', async () => {
        (revokeOtherActiveSessions as Mock).mockResolvedValue(false);
        const { result } = await renderLoaded();
        (getActiveSessions as Mock).mockResolvedValue([CURRENT, PHONE]);

        await act(() => result.current.revokeOtherSessions());

        expect(mockDispatch).not.toHaveBeenCalled();
        expect(ids(result.current.sessions)).toEqual(['current', 'phone']);
    });
});
