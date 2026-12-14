import { describe, expect, it } from 'vitest';

import {
    ALL_SERVICES_PATH,
    ANALYTICS_PAGES,
    PermissionCategory,
    SERVICE_ANALYTICS_PATH,
    accessibleAnalyticsPages,
    canUpdateAnalyticsPage,
} from '../pages';

const page = (service: string, hasAccess: boolean) => ({ service, hasAccess });

const analytics = (overrides: Partial<PermissionCategory> = {}): PermissionCategory => ({
    serviceCategory: 'Business analytics',
    hasAccess: true,
    services: [
        {
            hasAccess: true,
            services: [
                page('Growth Analytics', true),
                page('Customers Analytics', false),
                page('Service Analytics', true),
            ],
        },
    ],
    ...overrides,
});

const keysOf = (tree: PermissionCategory[] | null | undefined) =>
    accessibleAnalyticsPages(tree).map(entry => entry.key);

describe('accessibleAnalyticsPages', () => {
    it('lists only the pages the role is granted, in sidebar order', () => {
        expect(keysOf([{ serviceCategory: 'Dashboard', hasAccess: true }, analytics()])).toEqual([
            'growth',
            'services',
        ]);
    });

    it('matches the category whatever its case', () => {
        expect(keysOf([analytics({ serviceCategory: ' Business Analytics ' })])).toEqual([
            'growth',
            'services',
        ]);
    });

    it('grants nothing without Business analytics access, or before permissions load', () => {
        expect(keysOf([analytics({ hasAccess: false })])).toEqual([]);
        expect(keysOf([{ serviceCategory: 'Dashboard', hasAccess: true }])).toEqual([]);
        expect(keysOf(null)).toEqual([]);
        expect(keysOf(undefined)).toEqual([]);
    });

    it('needs the General group switched on as well as the page', () => {
        const groupOff = analytics();
        groupOff.services![0].hasAccess = false;

        expect(keysOf([groupOff])).toEqual([]);
    });

    it('keeps every page for a role saved before the pages existed, as today', () => {
        const everyPage = ['growth', 'customers', 'services', 'settings'];
        expect(keysOf([analytics({ services: [] })])).toEqual(everyPage);
        expect(keysOf([analytics({ services: undefined })])).toEqual(everyPage);
    });

    it('builds page paths that match the kebab-cased permission names', () => {
        expect(ANALYTICS_PAGES.map(entry => entry.path)).toEqual([
            '/system-user/business-analytics/growth-analytics',
            '/system-user/business-analytics/customers-analytics',
            '/system-user/business-analytics/service-analytics',
            '/system-user/business-analytics/settings',
        ]);
        expect(
            ANALYTICS_PAGES.every(entry =>
                entry.path.endsWith(entry.service.toLowerCase().split(' ').join('-'))
            )
        ).toBe(true);
        expect(SERVICE_ANALYTICS_PATH).toBe('/system-user/business-analytics/service-analytics');
        expect(ALL_SERVICES_PATH).toBe(
            '/system-user/business-analytics/service-analytics/all-services'
        );
    });
});

describe('canUpdateAnalyticsPage', () => {
    const withSettings = (settings: Record<string, boolean>, groupAccess = true) =>
        analytics({
            services: [
                {
                    hasAccess: groupAccess,
                    services: [
                        page('Service Analytics', true),
                        { service: 'Settings', hasAccess: true, update: false, ...settings },
                    ],
                },
            ],
        });

    it('allows changes only with update on the page, inside granted groups', () => {
        expect(canUpdateAnalyticsPage([withSettings({ update: true })], 'settings')).toBe(true);
        expect(canUpdateAnalyticsPage([withSettings({ update: false })], 'settings')).toBe(false);
        expect(
            canUpdateAnalyticsPage([withSettings({ update: true, hasAccess: false })], 'settings')
        ).toBe(false);
        expect(canUpdateAnalyticsPage([withSettings({ update: true }, false)], 'settings')).toBe(
            false
        );
    });

    it('never allows changes from a role saved before the pages existed, or with no tree', () => {
        expect(canUpdateAnalyticsPage([analytics({ services: [] })], 'settings')).toBe(false);
        expect(canUpdateAnalyticsPage(null, 'settings')).toBe(false);
    });
});
