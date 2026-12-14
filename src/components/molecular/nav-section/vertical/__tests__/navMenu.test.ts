import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
    findActiveNavKey,
    findRouteOpenKeys,
    transformNavData,
    useNavMenuOpenKeys,
} from '../navMenu';

const ANALYTICS = '/system-user/business-analytics';

const items = transformNavData([
    { key: '/system-user/dashboard', label: 'Dashboard', stringLabel: 'Dashboard' },
    {
        key: ANALYTICS,
        label: 'Business Analytics',
        stringLabel: 'Business Analytics',
        children: [
            { key: `${ANALYTICS}/growth-analytics`, label: 'Growth', stringLabel: 'Growth' },
            { key: `${ANALYTICS}/service-analytics`, label: 'Service', stringLabel: 'Service' },
        ],
    },
    { key: '', label: 'Divider' },
]);

describe('transformNavData', () => {
    it('drops stringLabel at every level and keeps children only where there are some', () => {
        expect(items[0]).toEqual({
            key: '/system-user/dashboard',
            label: 'Dashboard',
            disabled: false,
        });
        expect(items[1]).toMatchObject({
            key: ANALYTICS,
            children: [
                { key: `${ANALYTICS}/growth-analytics`, label: 'Growth', disabled: false },
                { key: `${ANALYTICS}/service-analytics`, label: 'Service', disabled: false },
            ],
        });
        expect(items[1]).not.toHaveProperty('stringLabel');
        expect(transformNavData([{ key: '/a', children: [] }])[0]).not.toHaveProperty('children');
    });

    it('gives an empty key a placeholder and disables it, as before', () => {
        expect(items[2].key).not.toBe('');
        expect(items[2].disabled).toBe(true);
    });
});

describe('findActiveNavKey', () => {
    it('picks the deepest item whose route the page is on', () => {
        expect(findActiveNavKey(items, `${ANALYTICS}/service-analytics/all-services`)).toBe(
            `${ANALYTICS}/service-analytics`
        );
        expect(findActiveNavKey(items, ANALYTICS)).toBe(ANALYTICS);
    });

    it('falls back to the first path segment when nothing matches', () => {
        expect(findActiveNavKey(items, '/system-user-other/x')).toBe('/system-user-other');
    });
});

describe('findRouteOpenKeys', () => {
    it('opens the parent of the current page, and nothing on other pages', () => {
        expect(findRouteOpenKeys(items, `${ANALYTICS}/growth-analytics`)).toEqual([ANALYTICS]);
        expect(findRouteOpenKeys(items, ANALYTICS)).toEqual([ANALYTICS]);
        expect(findRouteOpenKeys(items, '/system-user/dashboard')).toEqual([]);
    });
});

describe('useNavMenuOpenKeys', () => {
    it('opens the current parent, lets the user collapse it, and reopens it on the next visit', () => {
        const { result, rerender } = renderHook(
            ({ pathname }) => useNavMenuOpenKeys(items, pathname),
            { initialProps: { pathname: `${ANALYTICS}/growth-analytics` } }
        );

        expect(result.current.openKeys).toEqual([ANALYTICS]);

        act(() => result.current.setOpenKeys([]));
        expect(result.current.openKeys).toEqual([]);

        rerender({ pathname: '/system-user/dashboard' });
        expect(result.current.openKeys).toEqual([]);

        rerender({ pathname: `${ANALYTICS}/service-analytics` });
        expect(result.current.openKeys).toEqual([ANALYTICS]);
    });
});
