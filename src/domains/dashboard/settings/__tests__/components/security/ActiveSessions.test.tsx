import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Mock, afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import ActiveSessions from '../../../components/security/ActiveSessions';
import useActiveSessions from '../../../hooks/security/useActiveSessions';
import { ActiveSession } from '../../../types/activeSessions';

vi.mock('../../../hooks/security/useActiveSessions', () => ({ default: vi.fn() }));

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
const LAPTOP = session({ id: 'laptop', browser: 'Firefox', os: 'Windows', ip: '10.0.0.2' });
const SUB_USER_PHONE = session({
    id: 'sub-phone',
    device: 'Mobile browser',
    browser: 'Safari',
    os: 'iOS',
    userType: 'subUser',
    userName: 'faris',
});

const renderWith = (overrides: Partial<ReturnType<typeof useActiveSessions>> = {}) => {
    const state = {
        sessions: [CURRENT, LAPTOP, SUB_USER_PHONE],
        isLoading: false,
        loadFailed: false,
        isRevoking: false,
        reload: vi.fn(),
        revokeSession: vi.fn().mockResolvedValue(undefined),
        revokeOtherSessions: vi.fn().mockResolvedValue(undefined),
        ...overrides,
    };
    (useActiveSessions as Mock).mockReturnValue(state);
    return { ...render(<ActiveSessions />), state };
};

const realGetComputedStyle = window.getComputedStyle.bind(window);

beforeAll(() => {
    window.getComputedStyle = ((element: Element) =>
        realGetComputedStyle(element)) as typeof window.getComputedStyle;
});

afterAll(() => {
    window.getComputedStyle = realGetComputedStyle;
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('ActiveSessions', () => {
    it('shows a skeleton and no actions while the sessions load', () => {
        const { container } = renderWith({ isLoading: true });

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Log out all other sessions' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Log out' })).toBeNull();
    });

    it('lists each device, marks this one and the sub-user, and offers logout only for the others', () => {
        renderWith();

        expect(screen.getByText('Chrome on OS X')).toBeInTheDocument();
        expect(screen.getByText('Firefox on Windows')).toBeInTheDocument();
        expect(screen.getByText('Safari on iOS')).toBeInTheDocument();
        expect(screen.getByText('This device')).toBeInTheDocument();
        expect(screen.getByText('Sub user: faris')).toBeInTheDocument();
        expect(screen.getByText(/^Desktop · IP 10\.0\.0\.2 · Signed in /)).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: 'Log out' })).toHaveLength(2);
    });

    it('names a device by its type when the browser is unknown', () => {
        renderWith({
            sessions: [
                session({ id: 'app', device: 'Mobile app', browser: null, os: null, ip: null }),
            ],
        });

        expect(screen.getByText('Mobile app')).toBeInTheDocument();
    });

    it('shows when a session that predates the list was last active', () => {
        renderWith({ sessions: [session({ id: 'old', loginAt: null })] });

        expect(screen.getByText(/· Last active /)).toBeInTheDocument();
    });

    it('asks before logging a session out', async () => {
        const { state } = renderWith();

        fireEvent.click(screen.getAllByRole('button', { name: 'Log out' })[0]);

        expect(await screen.findByText('Log out this session?')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Firefox on Windows will be signed out of your account and will need to log in again.'
            )
        ).toBeInTheDocument();
        expect(state.revokeSession).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'Yes' }));

        await waitFor(() => expect(state.revokeSession).toHaveBeenCalledWith('laptop'));
        expect(state.revokeSession).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Yes' })).toBeNull());
    });

    it('logs out all other sessions after confirmation', async () => {
        const { state } = renderWith();

        fireEvent.click(screen.getByRole('button', { name: 'Log out all other sessions' }));
        expect(await screen.findByText('Log out all other sessions?')).toBeInTheDocument();
        expect(state.revokeOtherSessions).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'Yes' }));

        await waitFor(() => expect(state.revokeOtherSessions).toHaveBeenCalledTimes(1));
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Yes' })).toBeNull());
    });

    it('disables every logout while a logout is still running', () => {
        renderWith({ isRevoking: true });

        const logoutButtons = screen.getAllByRole('button', { name: 'Log out' });
        expect(logoutButtons).toHaveLength(2);
        logoutButtons.forEach(button => expect(button).toBeDisabled());
        expect(screen.getByRole('button', { name: 'Log out all other sessions' })).toBeDisabled();
    });

    it('offers no logout-all when this is the only session', () => {
        renderWith({ sessions: [CURRENT] });

        expect(screen.queryByRole('button', { name: 'Log out all other sessions' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Log out' })).toBeNull();
    });

    it('offers a retry instead of an empty list when the sessions could not be loaded', () => {
        const { state } = renderWith({ loadFailed: true });

        expect(screen.getByText("We couldn't load your active sessions")).toBeInTheDocument();
        expect(screen.queryByText('No active sessions found')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Log out all other sessions' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Log out' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

        expect(state.reload).toHaveBeenCalledTimes(1);
    });

    it('says so when there is no session to show', () => {
        renderWith({ sessions: [] });

        expect(screen.getByText('No active sessions found')).toBeInTheDocument();
    });
});
