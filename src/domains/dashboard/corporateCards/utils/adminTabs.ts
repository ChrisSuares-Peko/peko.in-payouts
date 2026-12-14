import { ADMIN_TABS } from './data';
import { TabItem } from './types';

export const ACCOUNTING_EXPORT_TAB_KEY = 'accounting-export';
export const DEFAULT_ADMIN_TAB = 'dashboard';
export const ACTIVE_TAB_PARAM = 'activeTab';

export const visibleAdminTabs = (canExport: boolean, tabs: TabItem[] = ADMIN_TABS): TabItem[] =>
    canExport ? tabs : tabs.filter(tab => tab.key !== ACCOUNTING_EXPORT_TAB_KEY);

export const initialAdminTab = (search: string, tabs: TabItem[]): string => {
    const wanted = new URLSearchParams(search).get(ACTIVE_TAB_PARAM);
    if (!wanted) return DEFAULT_ADMIN_TAB;
    const keys = tabs.flatMap(tab => [tab.key, ...(tab.children ?? []).map(child => child.key)]);
    return keys.includes(wanted) ? wanted : DEFAULT_ADMIN_TAB;
};
