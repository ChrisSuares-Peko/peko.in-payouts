import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import usePostpaidNavData from '../../../hooks/postpaid/usePostpaidNavData';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
}));

const given = (data: unknown[]) =>
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { services: { services: { data } } } })
    );

beforeEach(() => vi.clearAllMocks());

describe('usePostpaidNavData', () => {
    it('answers no access without a granted Postpaid category', () => {
        given([{ serviceCategory: 'Postpaid', hasAccess: false, services: [] }]);
        expect(renderHook(() => usePostpaidNavData()).result.current).toEqual({
            hasAccess: false,
            pages: [],
        });
    });

    it('keeps Overview and the granted pages in menu order, whatever group they sit in', () => {
        given([
            {
                serviceCategory: 'Postpaid',
                hasAccess: true,
                services: [
                    {
                        category: 'Setup',
                        hasAccess: true,
                        services: [{ service: 'Settings', hasAccess: true }],
                    },
                    {
                        category: 'Operations',
                        hasAccess: true,
                        services: [
                            { service: 'Applications', hasAccess: true },
                            { service: 'Payments', hasAccess: false },
                        ],
                    },
                ],
            },
        ]);
        const { result } = renderHook(() => usePostpaidNavData());

        expect(result.current.hasAccess).toBe(true);
        expect(result.current.pages.map(page => page.label)).toEqual([
            'Overview',
            'Applications',
            'Settings',
        ]);
    });
});
