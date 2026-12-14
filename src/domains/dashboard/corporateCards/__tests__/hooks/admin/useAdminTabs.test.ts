import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UserRole } from '@customtypes/general';
import { useAppSelector } from '@src/hooks/store';
import { checkSubServiceAccessCorporate } from '@utils/checkAccess';

import { useAdminTabs } from '../../../hooks/admin/useAdminTabs';
import { ACCOUNTING_EXPORT_TAB_KEY } from '../../../utils/adminTabs';

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));
vi.mock('@utils/checkAccess', () => ({ checkSubServiceAccessCorporate: vi.fn() }));

const LOADED_SERVICES = { data: [] };

const session = (role: string, services: unknown = LOADED_SERVICES) =>
    (useAppSelector as any).mockImplementation((select: any) =>
        select({ reducer: { auth: { role }, services: { services } } })
    );

const render = () => renderHook(() => useAdminTabs()).result.current;

const keysOf = (result: ReturnType<typeof useAdminTabs>) => result.tabs.map(tab => tab.key);

beforeEach(() => vi.clearAllMocks());

describe('useAdminTabs', () => {
    it('shows the export tab to the account owner when the Reports permission grants Accounting Export', () => {
        session(UserRole.CORPORATE);
        (checkSubServiceAccessCorporate as any).mockReturnValue(true);

        const result = render();

        expect(checkSubServiceAccessCorporate).toHaveBeenCalledWith('Reports', 'Accounting Export');
        expect(result.canExport).toBe(true);
        expect(keysOf(result)).toContain(ACCOUNTING_EXPORT_TAB_KEY);
    });

    it('hides it from the owner when the partner has not granted Accounting Export under Reports', () => {
        session(UserRole.CORPORATE);
        (checkSubServiceAccessCorporate as any).mockReturnValue(false);

        const result = render();

        expect(result.canExport).toBe(false);
        expect(keysOf(result)).not.toContain(ACCOUNTING_EXPORT_TAB_KEY);
    });

    it('hides it from employee card admins whatever the permission says', () => {
        session(UserRole.EMPLOYEE);
        (checkSubServiceAccessCorporate as any).mockReturnValue(true);

        expect(keysOf(render())).not.toContain(ACCOUNTING_EXPORT_TAB_KEY);
    });

    it('hides it until the services tree has loaded', () => {
        session(UserRole.CORPORATE, null);
        (checkSubServiceAccessCorporate as any).mockReturnValue(true);

        expect(render().canExport).toBe(false);
    });
});
