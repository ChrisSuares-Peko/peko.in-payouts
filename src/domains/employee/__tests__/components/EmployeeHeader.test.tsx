import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import { getAvailableRoles } from '@domains/auth/api/index';
import { paths } from '@routes/paths';
import { useAppSelector } from '@src/hooks/store';
import { handleLogout } from '@src/services/handleLogout';

import EmployeeHeader from '../../components/EmployeeHeader';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return { ...actual, useNavigate: vi.fn() };
});

vi.mock('@src/services/handleLogout', () => ({
    handleLogout: vi.fn(),
}));

vi.mock('@domains/auth/api/index', () => ({
    getAvailableRoles: vi.fn(),
}));

const mockSwitchRole = vi.fn();
vi.mock('@domains/auth/hooks/useSwitchRole', () => ({
    default: () => ({ switchRole: mockSwitchRole }),
}));

// The bell has its own data (notifications API, live updates); the header only places it.
vi.mock('../../components/EssNotificationBell', () => ({
    default: () => <span data-testid="ess-notification-bell" />,
}));

// The account menu opens from the avatar / name row.
const openMenu = () => fireEvent.click(screen.getByText('akshay'));

describe('EmployeeHeader', () => {
    const mockNavigate = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        (useNavigate as unknown as Mock).mockReturnValue(mockNavigate);
        (useAppSelector as unknown as Mock).mockImplementation((selectorFn: any) =>
            selectorFn({ reducer: { auth: { username: 'akshay' } } })
        );
        (handleLogout as unknown as Mock).mockResolvedValue(undefined);
        (getAvailableRoles as unknown as Mock).mockResolvedValue([]);
    });

    it('renders the display name and role from the store', () => {
        render(<EmployeeHeader />);

        expect(screen.getByText('akshay')).toBeInTheDocument();
        expect(screen.getByText('Employee')).toBeInTheDocument();
        expect(screen.getByText('A')).toBeInTheDocument();
    });

    it('falls back to "Employee" (with an "E" avatar initial) when there is no username', () => {
        (useAppSelector as unknown as Mock).mockImplementation((selectorFn: any) =>
            selectorFn({ reducer: { auth: { username: '' } } })
        );

        render(<EmployeeHeader />);

        // displayName defaults to 'Employee' before the icon-fallback check runs, so the
        // avatar always renders an initial (never the UserOutlined icon) in current behavior.
        expect(screen.getAllByText('Employee')).toHaveLength(2);
        expect(screen.getByText('E')).toBeInTheDocument();
    });

    it('prefers the employee name over the username', () => {
        (useAppSelector as unknown as Mock).mockImplementation((selectorFn: any) =>
            selectorFn({
                reducer: { auth: { username: 'akshay@peko.one', employeeName: 'Akshay P Nair' } },
            })
        );

        render(<EmployeeHeader />);

        expect(screen.getByText('Akshay P Nair')).toBeInTheDocument();
    });

    it('shows the notification bell next to the account menu', () => {
        render(<EmployeeHeader />);

        expect(screen.getByTestId('ess-notification-bell')).toBeInTheDocument();
    });

    it('opens the account menu and goes to the profile page from "Profile"', async () => {
        render(<EmployeeHeader />);

        openMenu();
        fireEvent.click(await screen.findByText('Profile'));

        expect(mockNavigate).toHaveBeenCalledWith(paths.employee.profile);
    });

    it('signs out from "Sign out" in the account menu', async () => {
        render(<EmployeeHeader />);

        openMenu();
        fireEvent.click(await screen.findByText('Sign out'));

        await waitFor(() => expect(handleLogout).toHaveBeenCalledTimes(1));
    });

    it('guards against a second sign out while the first is in flight', async () => {
        let resolveLogout: () => void = () => {};
        (handleLogout as unknown as Mock).mockReturnValue(
            new Promise<void>(resolve => {
                resolveLogout = resolve;
            })
        );

        render(<EmployeeHeader />);

        openMenu();
        fireEvent.click(await screen.findByText('Sign out'));
        openMenu();
        fireEvent.click(await screen.findByText('Sign out'));

        expect(handleLogout).toHaveBeenCalledTimes(1);

        resolveLogout();
        await waitFor(() => {});
    });

    it('offers "Corporate Account" when the login also has corporate access, and switches to it', async () => {
        (getAvailableRoles as unknown as Mock).mockResolvedValue([
            { role: 'user' },
            { role: 'corporate' },
        ]);

        render(<EmployeeHeader />);
        await waitFor(() => expect(getAvailableRoles).toHaveBeenCalled());

        openMenu();
        fireEvent.click(await screen.findByText('Corporate Account'));

        await waitFor(() => expect(mockSwitchRole).toHaveBeenCalledWith('corporate'));
    });
});
