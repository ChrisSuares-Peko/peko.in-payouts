import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';

import { useOAuthReturn } from '../../../accountingExport/hooks/useOAuthReturn';

const navigate = vi.fn();
let search = '';

vi.mock('react-router-dom', () => ({
    useLocation: () => ({ search }),
    useNavigate: () => navigate,
}));
vi.mock('@src/hooks/store', () => ({ useAppDispatch: vi.fn(), useAppSelector: vi.fn() }));

const onSelectOrganization = vi.fn();

describe('useOAuthReturn', () => {
    const dispatch = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        (useAppDispatch as any).mockReturnValue(dispatch);
    });

    it('explains a Zoho login without any Zoho Books organisation', () => {
        search =
            '?activeTab=accounting-export&integration=zoho-books&result=failed&reason=no-organization';

        renderHook(() => useOAuthReturn({ ready: true, onSelectOrganization }));

        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({
                    variant: 'error',
                    description: expect.stringMatching(/no Zoho Books organisation/i),
                }),
            })
        );
        expect(onSelectOrganization).not.toHaveBeenCalled();
        expect(navigate).toHaveBeenCalledWith(
            { search: 'activeTab=accounting-export' },
            { replace: true }
        );
    });
});
