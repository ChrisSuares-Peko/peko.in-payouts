import { describe, expect, it } from 'vitest';

import {
    ACCOUNTING_EXPORT_TAB_KEY,
    initialAdminTab,
    visibleAdminTabs,
} from '../../utils/adminTabs';
import { ADMIN_TABS } from '../../utils/data';

describe('visibleAdminTabs', () => {
    it('shows the accounting export tab right after the account statement when the export is allowed', () => {
        const keys = visibleAdminTabs(true).map(tab => tab.key);

        expect(keys.indexOf(ACCOUNTING_EXPORT_TAB_KEY)).toBe(keys.indexOf('account-statement') + 1);
        expect(ADMIN_TABS.find(tab => tab.key === ACCOUNTING_EXPORT_TAB_KEY)).toMatchObject({
            label: 'Accounting Export',
            marker: 'New',
        });
    });

    it('hides it otherwise', () => {
        expect(visibleAdminTabs(false).map(tab => tab.key)).not.toContain(
            ACCOUNTING_EXPORT_TAB_KEY
        );
        expect(visibleAdminTabs(false)).toHaveLength(ADMIN_TABS.length - 1);
    });
});

describe('initialAdminTab', () => {
    const tabs = [
        { key: 'dashboard', label: 'Dashboard' },
        { key: 'more', label: 'More', children: [{ key: 'settings', label: 'Settings' }] },
        { key: ACCOUNTING_EXPORT_TAB_KEY, label: 'Accounting Export' },
    ];

    it('opens the tab named in the query string when it exists', () => {
        expect(
            initialAdminTab(
                '?activeTab=accounting-export&integration=zoho-books&result=connected',
                tabs
            )
        ).toBe(ACCOUNTING_EXPORT_TAB_KEY);
        expect(initialAdminTab('?activeTab=settings', tabs)).toBe('settings');
    });

    it('falls back to the dashboard for a missing or unknown tab', () => {
        expect(initialAdminTab('', tabs)).toBe('dashboard');
        expect(initialAdminTab('?activeTab=nope', tabs)).toBe('dashboard');
    });
});
