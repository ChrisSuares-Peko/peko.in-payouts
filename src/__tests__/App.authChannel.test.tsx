import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';

const listeners: ((event: { data: unknown }) => void)[] = [];
const mockAdoptSavedSession = vi.fn();
const mockClearData = vi.fn();

vi.mock('../antd.config', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../components/molecular/modals/PrivacyPolicyGate', () => ({ default: () => null }));
vi.mock('../hooks/useCustomNotification', () => ({
    default: () => ({ contextHolder: null }),
}));
vi.mock('../hooks/useScrollToTop', () => ({ useScrollToTop: () => undefined }));
vi.mock('../routes/sections', () => ({ default: () => null }));
vi.mock('../services/handleLogout', () => ({ clearData: () => mockClearData() }));
vi.mock('../services/sessionTokens', () => ({
    SESSION_TOKENS_MESSAGE: 'sessionTokens',
    adoptSavedSession: () => mockAdoptSavedSession(),
}));
vi.mock('../utils/tabId', () => ({ TAB_ID: 'this-tab' }));

vi.stubGlobal(
    'BroadcastChannel',
    class {
        received = listeners;

        addEventListener(type: string, listener: (event: { data: unknown }) => void) {
            if (type === 'message') this.received.push(listener);
        }

        removeEventListener = vi.fn();
    }
);

const announce = (data: unknown) => listeners.forEach(listener => listener({ data }));

beforeEach(() => {
    vi.clearAllMocks();
    listeners.length = 0;
});

describe('App, messages from other tabs', () => {
    it('takes the session another tab has just refreshed', () => {
        render(<App />);

        announce({ type: 'sessionTokens', tabId: 'other-tab' });

        expect(mockAdoptSavedSession).toHaveBeenCalledTimes(1);
        expect(mockClearData).not.toHaveBeenCalled();
    });

    it('ignores its own refresh', () => {
        render(<App />);

        announce({ type: 'sessionTokens', tabId: 'this-tab' });

        expect(mockAdoptSavedSession).not.toHaveBeenCalled();
    });

    it('still clears the session when another tab logs out', () => {
        render(<App />);

        announce('logout');

        expect(mockClearData).toHaveBeenCalledTimes(1);
        expect(mockAdoptSavedSession).not.toHaveBeenCalled();
    });
});
