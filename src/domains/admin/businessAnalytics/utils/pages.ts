import { paths } from '@src/routes/paths';

export type AnalyticsPageKey = 'growth' | 'customers' | 'services' | 'settings';

export interface AnalyticsPage {
    key: AnalyticsPageKey;
    service: string;
    path: string;
}

interface PermissionLeaf {
    service?: string;
    hasAccess?: boolean;
    update?: boolean;
}

interface PermissionGroup {
    hasAccess?: boolean;
    services?: PermissionLeaf[];
}

export interface PermissionCategory {
    serviceCategory?: string;
    hasAccess?: boolean;
    services?: PermissionGroup[];
}

const BUSINESS_ANALYTICS_CATEGORY = 'business analytics';

export const ANALYTICS_PAGES_GROUP = 'General';

const pagePath = (segment: string) => `${paths.businessAnalytics.index}/${segment}`;

export const ANALYTICS_PAGES: AnalyticsPage[] = [
    { key: 'growth', service: 'Growth Analytics', path: pagePath(paths.businessAnalytics.growth) },
    {
        key: 'customers',
        service: 'Customers Analytics',
        path: pagePath(paths.businessAnalytics.customers),
    },
    {
        key: 'services',
        service: 'Service Analytics',
        path: pagePath(paths.businessAnalytics.services),
    },
    { key: 'settings', service: 'Settings', path: pagePath(paths.businessAnalytics.settings) },
];

export const SERVICE_ANALYTICS_PATH = pagePath(paths.businessAnalytics.services);

export const ALL_SERVICES_PATH = `${SERVICE_ANALYTICS_PATH}/${paths.businessAnalytics.allServices}`;

export const ALL_CUSTOMERS_PATH = `${SERVICE_ANALYTICS_PATH}/${paths.businessAnalytics.allCustomers}`;

const analyticsCategory = (tree: readonly PermissionCategory[] | null | undefined) =>
    tree?.find(node => node?.serviceCategory?.trim().toLowerCase() === BUSINESS_ANALYTICS_CATEGORY);

export const canUpdateAnalyticsPage = (
    tree: readonly PermissionCategory[] | null | undefined,
    key: AnalyticsPageKey
) => {
    const page = ANALYTICS_PAGES.find(entry => entry.key === key);
    const category = analyticsCategory(tree);
    if (!page || category?.hasAccess !== true) return false;
    return (category.services ?? []).some(
        group =>
            group?.hasAccess === true &&
            (group.services ?? []).some(
                leaf =>
                    leaf?.service === page.service &&
                    leaf.hasAccess === true &&
                    leaf.update === true
            )
    );
};

export const accessibleAnalyticsPages = (
    tree: readonly PermissionCategory[] | null | undefined
): AnalyticsPage[] => {
    const category = analyticsCategory(tree);
    if (category?.hasAccess !== true) return [];

    const pageEntries = (category.services ?? []).flatMap(group =>
        (group?.services ?? [])
            .filter(leaf => ANALYTICS_PAGES.some(page => page.service === leaf?.service))
            .map(leaf => ({
                service: leaf.service,
                granted: group.hasAccess === true && leaf.hasAccess === true,
            }))
    );
    if (!pageEntries.length) return ANALYTICS_PAGES;

    return ANALYTICS_PAGES.filter(page =>
        pageEntries.some(entry => entry.service === page.service && entry.granted)
    );
};
