import axios from 'axios';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

let mockAuth: Record<string, unknown> = {};

vi.mock('axios', () => ({ default: { post: vi.fn() } }));
vi.mock('@store/store', () => ({
    store: { getState: () => ({ reducer: { auth: mockAuth } }) },
}));
vi.mock('@src/config-global', () => ({ SERVER_URL: 'https://api.test', PARTNER_ID: 'null' }));

// eslint-disable-next-line import/first
import { updateRefreshToken } from '../refreshToken';

beforeEach(() => {
    vi.clearAllMocks();
    mockAuth = {};
});

describe('updateRefreshToken', () => {
    it('gives up on a refresh that gets no answer within 20 seconds', () => {
        mockAuth = { refreshToken: 'r1', sessionId: 's1' };

        updateRefreshToken();

        expect(axios.post as Mock).toHaveBeenCalledWith(
            'https://api.test/user/refresh-token',
            { refreshToken: 'r1' },
            { timeout: 20000, headers: { sessionid: 's1' } }
        );
    });

    it('gives up after 20 seconds even when there is no session id to send', () => {
        mockAuth = { refreshToken: 'r1' };

        updateRefreshToken();

        expect(axios.post as Mock).toHaveBeenCalledWith(
            'https://api.test/user/refresh-token',
            { refreshToken: 'r1' },
            { timeout: 20000 }
        );
    });
});
