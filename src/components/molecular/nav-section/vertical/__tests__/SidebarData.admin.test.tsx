import { ReactNode } from 'react';

import { renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { checkSidebarkAccess } from '@utils/checkAccess';

import { useNavData } from '../SidebarData';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
}));

vi.mock('@utils/checkAccess', async () => ({
    ...(await vi.importActual<typeof import('@utils/checkAccess')>('@utils/checkAccess')),
    checkRole: (key: string) => paths.systemUser[key as keyof typeof paths.systemUser] ?? '',
    checkSidebarkAccess: vi.fn(),
}));

const ANALYTICS = '/system-user/business-analytics';

const analyticsTree = (pages: Record<string, boolean> | null) => [
    { serviceCategory: 'Dashboard', hasAccess: true, services: [] },
    {
        serviceCategory: 'Business analytics',
        hasAccess: true,
        services: pages
            ? [
                  {
                      category: 'General',
                      hasAccess: true,
                      services: Object.entries(pages).map(([service, hasAccess]) => ({
                          service,
                          hasAccess,
                      })),
                  },
              ]
            : [],
    },
];

const mockState = (tree: unknown[] = []) => {
    const state = {
        reducer: {
            auth: { role: 'system_user', id: 4 },
            services: { services: { data: tree } },
            corporateCards: { cardKybComplete: null },
        },
    };
    (useAppSelector as Mock).mockImplementation((selector: (s: typeof state) => unknown) =>
        selector(state)
    );
};

const allowLabels = (labels: string[]) =>
    (checkSidebarkAccess as Mock).mockImplementation((label: string) => labels.includes(label));

const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={['/system-user/manage']}>{children}</MemoryRouter>
);

const analyticsWrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[`${ANALYTICS}/growth-analytics`]}>{children}</MemoryRouter>
);

type Item = { key: string; children?: Item[] };

const keysOf = (items: Item[] | undefined) => (items ?? []).map(item => item.key);

const analyticsEntry = (items: unknown) =>
    (items as Item[]).find(item => item.key === ANALYTICS);

beforeEach(() => {
    vi.clearAllMocks();
    mockState();
});

describe('useNavData — admin sidebar', () => {
    it('lists Postpaid as one portal entry after Manage, without children', () => {
        allowLabels(['Dashboard', 'Manage', 'Postpaid', 'Accounting']);
        const { result } = renderHook(() => useNavData(), { wrapper });
        const items = (result.current ?? []) as Item[];

        expect(keysOf(items)).toEqual([
            '/system-user/dashboard',
            '/system-user/manage',
            '/system-user/postpaid',
            '/system-user/accounting',
        ]);
        expect(items.every(item => item.children === undefined)).toBe(true);
    });

    it('keeps the Postpaid illustration in its own colours on the active route', () => {
        allowLabels(['Manage', 'Postpaid']);
        const { result } = renderHook(() => useNavData(), {
            wrapper: ({ children }: { children: ReactNode }) => (
                <MemoryRouter initialEntries={['/system-user/postpaid']}>{children}</MemoryRouter>
            ),
        });
        const items = (result.current ?? []) as (Item & {
            icon: { props: { className: string } };
        })[];
        const postpaid = items.find(item => item.key === '/system-user/postpaid');

        expect(postpaid?.icon.props.className).toBe('');
    });

    it('hides the entry when the role has no Postpaid access', () => {
        allowLabels(['Manage']);
        const { result } = renderHook(() => useNavData(), { wrapper });

        expect(keysOf((result.current ?? []) as Item[])).toEqual(['/system-user/manage']);
    });
});

describe('useNavData — admin Business Analytics', () => {
    beforeEach(() => allowLabels(['Dashboard', 'Business Analytics']));

    it('nests only the analytics pages the role is granted', () => {
        mockState(
            analyticsTree({
                'Growth Analytics': true,
                'Customers Analytics': false,
                'Service Analytics': true,
            })
        );
        const { result } = renderHook(() => useNavData(), { wrapper: analyticsWrapper });

        expect(analyticsEntry(result.current)?.children?.map(child => child.key)).toEqual([
            `${ANALYTICS}/growth-analytics`,
            `${ANALYTICS}/service-analytics`,
        ]);
    });

    it('nests every page, Settings included, for a role saved before the pages existed', () => {
        mockState(analyticsTree(null));
        const { result } = renderHook(() => useNavData(), { wrapper: analyticsWrapper });

        expect(analyticsEntry(result.current)?.children).toHaveLength(4);
    });

    it('leaves Business Analytics as a plain entry when no page is granted', () => {
        mockState(
            analyticsTree({
                'Growth Analytics': false,
                'Customers Analytics': false,
                'Service Analytics': false,
            })
        );
        const { result } = renderHook(() => useNavData(), { wrapper: analyticsWrapper });

        expect(analyticsEntry(result.current)).toBeDefined();
        expect(analyticsEntry(result.current)).not.toHaveProperty('children');
    });

    it('keeps other admin entries flat', () => {
        mockState(analyticsTree({ 'Growth Analytics': true }));
        const { result } = renderHook(() => useNavData(), { wrapper: analyticsWrapper });

        const dashboard = (result.current as unknown as Item[]).find(
            item => item.key === '/system-user/dashboard'
        );
        expect(dashboard).toBeDefined();
        expect(dashboard).not.toHaveProperty('children');
    });
});
