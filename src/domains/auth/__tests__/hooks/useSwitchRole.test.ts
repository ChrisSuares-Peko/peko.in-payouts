import { act, renderHook } from '@testing-library/react';
import { afterAll, beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';
import { persistor } from '@src/store/store';

import { switchRole as switchRoleApi } from '../../api/index';
import useSwitchRole from '../../hooks/useSwitchRole';

const steps: string[] = [];
const mockDispatch = vi.fn(() => steps.push('dispatch'));
const mockPostMessage = vi.fn(() => steps.push('broadcast'));
const mockClose = vi.fn();
const mockReplace = vi.fn(() => steps.push('reload'));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/store/store', () => ({
    persistor: { flush: vi.fn() },
}));

vi.mock('../../api/index', () => ({
    switchRole: vi.fn(),
}));

vi.mock('@src/domains/dashboard/corporateCards/utils/activeRole', () => ({
    EMPLOYEE_MODE_LANDING_ROUTE: '/employee-mode',
    holdsService: () => false,
}));

vi.mock('@src/utils/tabId', () => ({
    TAB_ID: 'test-tab',
}));

vi.stubGlobal(
    'BroadcastChannel',
    class {
        postMessage = mockPostMessage;

        close = mockClose;
    }
);

const originalLocation = window.location;
Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...originalLocation, replace: mockReplace },
});

const mockSwitchRoleApi = switchRoleApi as Mock;
const mockFlush = persistor.flush as Mock;

const switched = { token: 't2', refreshToken: 'rt2', sessionId: 's2', role: 'corporate' };

beforeEach(() => {
    vi.clearAllMocks();
    steps.length = 0;
    mockFlush.mockImplementation(async () => {
        steps.push('flush');
    });
});

afterAll(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
});

describe('useSwitchRole', () => {
    it('tells the other tabs to load the new session once it is saved, then reloads', async () => {
        mockSwitchRoleApi.mockResolvedValue(switched);
        const { result } = renderHook(() => useSwitchRole());

        let outcome: boolean | undefined;
        await act(async () => {
            outcome = await result.current.switchRole('corporate');
        });

        expect(outcome).toBe(true);
        expect(mockPostMessage).toHaveBeenCalledTimes(1);
        expect(mockPostMessage).toHaveBeenCalledWith({ type: 'login', tabId: 'test-tab' });
        expect(mockClose).toHaveBeenCalledTimes(1);
        expect(steps).toEqual(['dispatch', 'flush', 'broadcast', 'reload']);
        expect(mockReplace).toHaveBeenCalledWith(paths.dashboard.home);
    });

    it('still tells the other tabs when saving the session fails', async () => {
        mockSwitchRoleApi.mockResolvedValue(switched);
        mockFlush.mockRejectedValue(new Error('quota'));
        const { result } = renderHook(() => useSwitchRole());

        await act(async () => {
            await result.current.switchRole('corporate');
        });

        expect(mockPostMessage).toHaveBeenCalledWith({ type: 'login', tabId: 'test-tab' });
        expect(steps).toEqual(['dispatch', 'broadcast', 'reload']);
    });

    it('tells no other tab anything when the switch is refused', async () => {
        mockSwitchRoleApi.mockResolvedValue(false);
        const { result } = renderHook(() => useSwitchRole());

        let outcome: boolean | undefined;
        await act(async () => {
            outcome = await result.current.switchRole('user');
        });

        expect(outcome).toBe(false);
        expect(mockPostMessage).not.toHaveBeenCalled();
        expect(mockReplace).not.toHaveBeenCalled();
        expect(result.current.isSwitching).toBe(false);
    });
});
