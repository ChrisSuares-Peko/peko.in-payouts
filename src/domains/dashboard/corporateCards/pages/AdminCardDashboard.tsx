import { useState } from 'react';

import { useLocation } from 'react-router-dom';

import { useAppSelector } from '@src/hooks/store';

import { AdminDashboardHome, AuditTrailTrigger, CardsSection } from '../components/admin';
import CardAccountingExportTab from '../components/admin/accountingExport/CardAccountingExportTab';
import AdminReimbursementsSection from '../components/admin/AdminReimbursementsSection';
import AdminVendorInvoicesSection from '../components/admin/AdminVendorInvoicesSection';
import AuthSimulatorSection from '../components/admin/AuthSimulatorSection';
import { ApprovalRequests } from '../components/approvalRequests';
import { TabbedDashboard } from '../components/common';
import { PeopleLandingPage } from '../components/landingPage';
import { AccountStatementPage } from '../components/landingPage/statement';
import { TransactionsSection } from '../components/landingPage/transactions';
import { SettingsPage } from '../components/settings';
import { WalletTab } from '../components/wallet';
import { useAdminTabs } from '../hooks/admin/useAdminTabs';
import { ACCOUNTING_EXPORT_TAB_KEY, initialAdminTab } from '../utils/adminTabs';

/**
 * Admin-facing Corporate Cards dashboard (Figma: admin view).
 * Designed tabs go in the `content` map; everything else falls back to a Coming Soon page,
 * so other contributors can add a tab by dropping one entry here.
 */
const AdminCardDashboard = () => {
    const { tabs, canExport } = useAdminTabs();
    const focusLabel = useAppSelector(state => state.reducer.focusMode.label);
    const { search } = useLocation();
    const [defaultTab] = useState(() => initialAdminTab(search, tabs));

    return (
        <TabbedDashboard
            tabs={tabs}
            defaultTab={defaultTab}
            hideTabBar={Boolean(focusLabel)}
            content={{
                dashboard: <AdminDashboardHome />,
                wallet: <WalletTab />,
                cards: <CardsSection />,
                people: <PeopleLandingPage />,
                transactions: <TransactionsSection />,
                reconciliation: <AccountStatementPage />,
                'account-statement': <AccountStatementPage />,
                'approval-requests': <ApprovalRequests />,
                reimbursements: <AdminReimbursementsSection />,
                'vendor-invoices': <AdminVendorInvoicesSection />,
                ...(canExport ? { [ACCOUNTING_EXPORT_TAB_KEY]: <CardAccountingExportTab /> } : {}),

                'auth-simulator': <AuthSimulatorSection />,
                'audit-trail': <AuditTrailTrigger />,
                settings: <SettingsPage />,
            }}
        />
    );
};

export default AdminCardDashboard;
