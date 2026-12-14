import { jwtDecode } from 'jwt-decode';

import { loginSuccess } from '@src/domains/auth/slices/loginSlice';
import { TAB_ID } from '@src/utils/tabId';
// eslint-disable-next-line import/no-cycle
import { persistor, RootState, store } from '@store/store';

import { updateRefreshToken } from './refreshToken';

export const SESSION_TOKENS_MESSAGE = 'sessionTokens';

const REFRESH_LOCK = 'peko-session-refresh';

type AuthState = RootState['reducer']['auth'];

export type RefreshedSession = Record<string, unknown> & { token: string };

const expiryOf = (jwt?: string): number => {
    if (!jwt) return 0;
    try {
        return jwtDecode(jwt).exp ?? 0;
    } catch {
        return 0;
    }
};

const currentAuth = (): AuthState => (store.getState() as RootState).reducer.auth;

const savedAuth = (): Partial<AuthState> | null => {
    try {
        const saved = localStorage.getItem('persist:root');
        return saved ? JSON.parse(JSON.parse(saved).auth) : null;
    } catch {
        return null;
    }
};

const sameIdentity = (mine: Partial<AuthState>, saved: Partial<AuthState>) =>
    String(mine.id) === String(saved.id) &&
    mine.role === saved.role &&
    (mine.subCorporateId || null) === (saved.subCorporateId || null);

export const hasLiveAccessToken = () => expiryOf(currentAuth().token) > Date.now() / 1000;

export const adoptSavedSession = (): boolean => {
    const mine = currentAuth();
    const saved = savedAuth();
    if (
        !saved?.token ||
        !saved.refreshToken ||
        saved.token === mine.token ||
        !sameIdentity(mine, saved) ||
        expiryOf(saved.token) <= expiryOf(mine.token)
    ) {
        return false;
    }
    store.dispatch(
        loginSuccess({
            token: saved.token,
            refreshToken: saved.refreshToken,
            sessionId: saved.sessionId,
            sessionUUID: saved.sessionUUID,
            oauth_refreshToken: saved.oauth_refreshToken,
        })
    );
    return true;
};

const shareWithOtherTabs = async () => {
    await persistor.flush().catch(() => undefined);
    const authChannel = new BroadcastChannel('authChannel');
    try {
        authChannel.postMessage({ type: SESSION_TOKENS_MESSAGE, tabId: TAB_ID });
    } finally {
        authChannel.close();
    }
};

const requestRefresh = async (): Promise<RefreshedSession> => {
    const { data, status } = await updateRefreshToken();
    const refreshed = data?.data as RefreshedSession | undefined;
    if (status !== 200 || !refreshed?.token) {
        throw new Error('The session was not refreshed');
    }
    return refreshed;
};

const refreshNow = async (force: boolean): Promise<RefreshedSession | null> => {
    adoptSavedSession();
    if (!force && hasLiveAccessToken()) return null;
    const refreshed = await requestRefresh().catch(error => {
        if (!force && adoptSavedSession() && hasLiveAccessToken()) return null;
        throw error;
    });
    if (!refreshed) return null;
    const renewedUUID = (refreshed.sessionUUID as string | undefined) || currentAuth().sessionUUID;
    store.dispatch(
        loginSuccess({
            token: refreshed.token,
            refreshToken: refreshed.refreshToken as string,
            sessionId: refreshed.sessionId as string,
            ...(refreshed.oauth_refreshToken
                ? { oauth_refreshToken: refreshed.oauth_refreshToken as string }
                : {}),
            ...(renewedUUID ? { sessionUUID: renewedUUID } : {}),
        })
    );
    await shareWithOtherTabs().catch(() => undefined);
    return refreshed;
};

const withRefreshLock = <T>(work: () => Promise<T>): Promise<T> =>
    typeof navigator !== 'undefined' && navigator.locks?.request
        ? navigator.locks.request(REFRESH_LOCK, work).then(result => result)
        : work();

let pending: Promise<RefreshedSession | null> | null = null;

export const refreshSession = (force = false): Promise<RefreshedSession | null> => {
    if (pending && !force) return pending;
    const previous = pending ?? Promise.resolve(null);
    const run = previous.catch(() => null).then(() => withRefreshLock(() => refreshNow(force)));
    pending = run;
    const settle = () => {
        if (pending === run) pending = null;
    };
    run.then(settle, settle);
    return run;
};

export const sessionMovedOn = async (usedAuthorization: unknown): Promise<boolean> => {
    if (pending) await pending.catch(() => null);
    adoptSavedSession();
    const { token } = currentAuth();
    return (
        typeof usedAuthorization === 'string' && !!token && usedAuthorization !== `Bearer ${token}`
    );
};
