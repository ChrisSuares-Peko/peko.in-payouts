import axios from 'axios';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

const mockRefreshSession = vi.fn();
const mockPostMessage = vi.fn();
let mockAuth: Record<string, unknown> = {};

vi.mock('axios', () => ({ default: { post: vi.fn() } }));
vi.mock('@store/store', () => ({
    store: { getState: () => ({ reducer: { auth: mockAuth } }) },
    persistor: { pause: vi.fn(), flush: vi.fn(), purge: vi.fn() },
}));
vi.mock('../sessionTokens', () => ({ refreshSession: () => mockRefreshSession() }));
vi.mock('@src/services/ssoEntry', () => ({ shouldReturnToPartner: () => false }));
vi.mock('@src/config-global', () => ({ SERVER_URL: 'https://api.test', PARTNER_REDIRECT_URL: '' }));

vi.stubGlobal(
    'BroadcastChannel',
    class {
        postMessage = mockPostMessage;
    }
);
vi.stubGlobal('Moengage', undefined);

const jwt = (expInSeconds: number) =>
    `x.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expInSeconds }))}.x`;

const saveSession = (auth: Record<string, unknown>) =>
    localStorage.setItem('persist:root', JSON.stringify({ auth: JSON.stringify(auth) }));

beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    localStorage.clear();
    mockAuth = {};
});

describe('handleLogout', () => {
    it('logs out the session the shared refresh renewed when the saved token has expired', async () => {
        saveSession({ token: jwt(-60), refreshToken: jwt(3600), sessionId: 's1' });
        const renewed = {
            token: jwt(900),
            refreshToken: jwt(7200),
            sessionId: 's2',
            sessionUUID: 'u1',
        };
        mockRefreshSession.mockImplementation(async () => {
            mockAuth = renewed;
            return null;
        });
        const { handleLogout } = await import('../handleLogout');

        await handleLogout();

        expect(mockRefreshSession).toHaveBeenCalledTimes(1);
        expect(axios.post as Mock).toHaveBeenCalledWith(
            'https://api.test/user/logout',
            {},
            {
                headers: {
                    authorization: `Bearer ${renewed.token}`,
                    sessionid: 's2',
                    sessionuuid: 'u1',
                },
            }
        );
        expect(mockPostMessage).toHaveBeenCalledWith('logout');
    });

    it('still clears this browser when the refresh is refused', async () => {
        saveSession({ token: jwt(-60), refreshToken: jwt(3600), sessionId: 's1' });
        mockRefreshSession.mockRejectedValue(new Error('401'));
        const { handleLogout } = await import('../handleLogout');

        await handleLogout();

        expect(axios.post as Mock).not.toHaveBeenCalled();
        expect(mockPostMessage).toHaveBeenCalledWith('logout');
    });
});
