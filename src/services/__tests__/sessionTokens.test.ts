import { afterEach, beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { loginSuccess } from '@src/domains/auth/slices/loginSlice';

const steps: string[] = [];
const mockPostMessage = vi.fn(() => steps.push('broadcast'));
const mockClose = vi.fn();
let mockAuth: Record<string, unknown> = {};

vi.mock('@store/store', () => ({
    store: {
        dispatch: (action: { type: string; payload: Record<string, unknown> }) => {
            if (action.type === loginSuccess.type) mockAuth = { ...mockAuth, ...action.payload };
        },
        getState: () => ({ reducer: { auth: mockAuth } }),
    },
    persistor: {
        flush: vi.fn(async () => {
            steps.push('flush');
        }),
    },
}));
vi.mock('../refreshToken', () => ({ updateRefreshToken: vi.fn() }));
vi.mock('@src/utils/tabId', () => ({ TAB_ID: 'this-tab' }));

class FakeBroadcastChannel {
    postMessage = mockPostMessage;

    close = mockClose;
}

vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);

// eslint-disable-next-line import/first
import { updateRefreshToken } from '../refreshToken';
// eslint-disable-next-line import/first
import { adoptSavedSession, refreshSession, sessionMovedOn } from '../sessionTokens';

const mockUpdateRefreshToken = updateRefreshToken as Mock;

const jwt = (name: string, expInSeconds: number) =>
    `${name}.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expInSeconds }))}.x`;

const identity = { id: 1320, role: 'corporate', subCorporateId: null };

const saveSession = (auth: Record<string, unknown>) =>
    localStorage.setItem('persist:root', JSON.stringify({ auth: JSON.stringify(auth) }));

const refreshed = (token: string, refreshToken: string, sessionId: string) => ({
    status: 200,
    data: { data: { token, refreshToken, sessionId } },
});

const deferred = <T>() => {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>(done => {
        resolve = done;
    });
    return { promise, resolve };
};

beforeEach(() => {
    vi.clearAllMocks();
    steps.length = 0;
    localStorage.clear();
    mockAuth = {};
});

afterEach(() => {
    Reflect.deleteProperty(navigator, 'locks');
});

describe('refreshSession', () => {
    it('takes the session another tab already refreshed instead of refreshing again', async () => {
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        const newer = {
            ...identity,
            token: jwt('new', 900),
            refreshToken: jwt('new-r', 7200),
            sessionId: 's2',
        };
        saveSession(newer);

        await expect(refreshSession()).resolves.toBeNull();

        expect(mockUpdateRefreshToken).not.toHaveBeenCalled();
        expect(mockAuth).toMatchObject({
            token: newer.token,
            refreshToken: newer.refreshToken,
            sessionId: 's2',
        });
    });

    it('refreshes with the newest refresh token when every copy of the access token has expired', async () => {
        mockAuth = {
            ...identity,
            token: jwt('gen1', -120),
            refreshToken: jwt('gen1-r', 3600),
            sessionId: 's1',
        };
        const newer = {
            ...identity,
            token: jwt('gen2', -60),
            refreshToken: jwt('gen2-r', 7200),
            sessionId: 's2',
        };
        saveSession(newer);
        let sentWith: unknown;
        mockUpdateRefreshToken.mockImplementation(async () => {
            sentWith = mockAuth.refreshToken;
            return refreshed('gen3', 'gen3-r', 's3');
        });

        await refreshSession();

        expect(sentWith).toBe(newer.refreshToken);
        expect(mockAuth).toMatchObject({ token: 'gen3', refreshToken: 'gen3-r', sessionId: 's3' });
    });

    it('saves the refreshed session before telling the other tabs to take it', async () => {
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        mockUpdateRefreshToken.mockResolvedValue(refreshed('new', 'new-r', 's2'));

        await refreshSession();

        expect(steps).toEqual(['flush', 'broadcast']);
        expect(mockPostMessage).toHaveBeenCalledWith({ type: 'sessionTokens', tabId: 'this-tab' });
        expect(mockClose).toHaveBeenCalledTimes(1);
    });

    it('sends one refresh for all the requests of a tab that find the token expired', async () => {
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        const response = deferred<ReturnType<typeof refreshed>>();
        mockUpdateRefreshToken.mockReturnValue(response.promise);

        const first = refreshSession();
        const second = refreshSession();
        response.resolve(refreshed('new', 'new-r', 's2'));
        await Promise.all([first, second]);

        expect(mockUpdateRefreshToken).toHaveBeenCalledTimes(1);
    });

    it('never takes the saved session of another identity', async () => {
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        saveSession({
            ...identity,
            role: 'user',
            token: jwt('employee', 900),
            refreshToken: jwt('e-r', 7200),
            sessionId: 'e1',
        });
        mockUpdateRefreshToken.mockResolvedValue(refreshed('new', 'new-r', 's2'));

        await refreshSession();

        expect(mockUpdateRefreshToken).toHaveBeenCalledTimes(1);
        expect(mockAuth.token).toBe('new');
    });

    it('never takes a saved session older than its own', () => {
        const mine = {
            ...identity,
            token: jwt('mine', 900),
            refreshToken: jwt('mine-r', 7200),
            sessionId: 's2',
        };
        mockAuth = mine;
        saveSession({
            ...identity,
            token: jwt('older', 300),
            refreshToken: jwt('older-r', 3600),
            sessionId: 's1',
        });

        expect(adoptSavedSession()).toBe(false);
        expect(mockAuth).toEqual(mine);
    });

    it('takes the saved session exactly, dropping single sign-on keys the saved session does not have', () => {
        mockAuth = {
            ...identity,
            token: jwt('sso', -60),
            refreshToken: jwt('sso-r', 3600),
            sessionId: 's1',
            sessionUUID: 'stale-uuid',
            oauth_refreshToken: 'stale-oauth',
        };
        const newer = {
            ...identity,
            token: jwt('password', 900),
            refreshToken: jwt('password-r', 7200),
            sessionId: 's2',
        };
        saveSession(newer);

        expect(adoptSavedSession()).toBe(true);

        expect(mockAuth).toMatchObject({ token: newer.token, sessionId: 's2' });
        expect(mockAuth.sessionUUID).toBeUndefined();
        expect(mockAuth.oauth_refreshToken).toBeUndefined();
    });

    it('takes the single sign-on keys of the saved session along with its tokens', () => {
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        saveSession({
            ...identity,
            token: jwt('new', 900),
            refreshToken: jwt('new-r', 7200),
            sessionId: 's2',
            sessionUUID: 'uuid-2',
            oauth_refreshToken: 'oauth-2',
        });

        expect(adoptSavedSession()).toBe(true);

        expect(mockAuth).toMatchObject({ sessionUUID: 'uuid-2', oauth_refreshToken: 'oauth-2' });
    });

    it('always asks the server when a rebuilt session is required, even with a live token', async () => {
        mockAuth = {
            ...identity,
            token: jwt('live', 900),
            refreshToken: jwt('live-r', 3600),
            sessionId: 's1',
        };
        mockUpdateRefreshToken.mockResolvedValue(refreshed('rebuilt', 'rebuilt-r', 's2'));

        const result = await refreshSession(true);

        expect(mockUpdateRefreshToken).toHaveBeenCalledTimes(1);
        expect(result).toMatchObject({ token: 'rebuilt' });
        expect(mockAuth.token).toBe('rebuilt');
    });

    it('reports a refresh the server refused, and tells no other tab anything', async () => {
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        mockUpdateRefreshToken.mockRejectedValue(new Error('401'));

        await expect(refreshSession()).rejects.toThrow('401');

        expect(mockAuth.sessionId).toBe('s1');
        expect(mockPostMessage).not.toHaveBeenCalled();
    });

    it('treats a refresh that returned no token as refused', async () => {
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        mockUpdateRefreshToken.mockResolvedValue({ status: 200, data: { data: {} } });

        await expect(refreshSession()).rejects.toThrow();
        expect(mockAuth.sessionId).toBe('s1');
    });

    it('takes the session another tab refreshed while this tab was being refused', async () => {
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        const newer = {
            ...identity,
            token: jwt('new', 900),
            refreshToken: jwt('new-r', 7200),
            sessionId: 's2',
        };
        mockUpdateRefreshToken.mockImplementation(async () => {
            saveSession(newer);
            throw new Error('401');
        });

        await expect(refreshSession()).resolves.toBeNull();
        expect(mockAuth.token).toBe(newer.token);
    });

    it('keeps a refresh the server accepted when the other tabs cannot be told about it', async () => {
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        mockPostMessage.mockImplementationOnce(() => {
            throw new Error('DataCloneError');
        });
        mockUpdateRefreshToken.mockResolvedValue(refreshed('new', 'new-r', 's2'));

        await expect(refreshSession()).resolves.toMatchObject({ token: 'new' });

        expect(mockAuth).toMatchObject({ token: 'new', refreshToken: 'new-r', sessionId: 's2' });
        expect(mockClose).toHaveBeenCalledTimes(1);
    });

    it('keeps a refresh the server accepted in a browser without BroadcastChannel', async () => {
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        mockUpdateRefreshToken.mockResolvedValue(refreshed('new', 'new-r', 's2'));
        vi.stubGlobal('BroadcastChannel', undefined);

        try {
            await expect(refreshSession()).resolves.toMatchObject({ token: 'new' });
        } finally {
            vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
        }

        expect(mockAuth.token).toBe('new');
    });

    it('lets the next refresh through after one that timed out', async () => {
        let held: Promise<unknown> = Promise.resolve();
        const request = vi.fn((name: string, work: () => Promise<unknown>) => {
            const run = held.then(work);
            held = run.catch(() => undefined);
            return run;
        });
        Object.defineProperty(navigator, 'locks', { configurable: true, value: { request } });
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        mockUpdateRefreshToken
            .mockRejectedValueOnce(new Error('timeout of 20000ms exceeded'))
            .mockResolvedValueOnce(refreshed('new', 'new-r', 's2'));

        await expect(refreshSession()).rejects.toThrow('timeout of 20000ms exceeded');
        await expect(refreshSession()).resolves.toMatchObject({ token: 'new' });

        expect(mockUpdateRefreshToken).toHaveBeenCalledTimes(2);
        expect(request).toHaveBeenCalledTimes(2);
    });

    it('refreshes inside a lock shared by every tab when the browser has one', async () => {
        const request = vi.fn((name: string, work: () => Promise<unknown>) => work());
        Object.defineProperty(navigator, 'locks', { configurable: true, value: { request } });
        mockAuth = {
            ...identity,
            token: jwt('old', -60),
            refreshToken: jwt('old-r', 3600),
            sessionId: 's1',
        };
        mockUpdateRefreshToken.mockResolvedValue(refreshed('new', 'new-r', 's2'));

        await refreshSession();

        expect(request).toHaveBeenCalledWith('peko-session-refresh', expect.any(Function));
        expect(mockAuth.token).toBe('new');
    });
});

describe('sessionMovedOn', () => {
    it('says so when the refused request used a token that has since been replaced', async () => {
        mockAuth = {
            ...identity,
            token: jwt('current', 900),
            refreshToken: jwt('r', 3600),
            sessionId: 's2',
        };

        await expect(sessionMovedOn(`Bearer ${jwt('replaced', 900)}`)).resolves.toBe(true);
    });

    it('says no when the refused request used the current token', async () => {
        mockAuth = {
            ...identity,
            token: jwt('current', 900),
            refreshToken: jwt('r', 3600),
            sessionId: 's2',
        };

        await expect(sessionMovedOn(`Bearer ${mockAuth.token}`)).resolves.toBe(false);
    });

    it('takes a session another tab refreshed before deciding', async () => {
        const used = jwt('used', 900);
        mockAuth = { ...identity, token: used, refreshToken: jwt('r', 3600), sessionId: 's1' };
        saveSession({
            ...identity,
            token: jwt('other-tab', 1800),
            refreshToken: jwt('r2', 7200),
            sessionId: 's2',
        });

        await expect(sessionMovedOn(`Bearer ${used}`)).resolves.toBe(true);
    });

    it('waits for a refresh already on its way before deciding', async () => {
        const used = jwt('old', -60);
        mockAuth = { ...identity, token: used, refreshToken: jwt('old-r', 3600), sessionId: 's1' };
        const response = deferred<ReturnType<typeof refreshed>>();
        mockUpdateRefreshToken.mockReturnValue(response.promise);

        const refreshing = refreshSession();
        const decision = sessionMovedOn(`Bearer ${used}`);
        response.resolve(refreshed(jwt('new', 900), 'new-r', 's2'));

        await expect(decision).resolves.toBe(true);
        await refreshing;
    });
});
