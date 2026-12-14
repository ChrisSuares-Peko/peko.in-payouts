import { ReactNode, useEffect } from 'react';

import { Tabs } from 'antd';

import CtrlPayBoundary from './common/CtrlPayBoundary';
import IssuedByMswipe from './common/IssuedByMswipe';
import DashboardTab from './dashboard/DashboardTab';
import FundsTab from './funds/FundsTab';
import SettingsTab from './settings/SettingsTab';
import StatementsTab from './statements/StatementsTab';
import TransactionsTab from './transactions/TransactionsTab';
import UsersTab from './users/UsersTab';
import { useCtrlPayTab } from '../hooks/useCtrlPayTab';
import { CtrlPayTab } from '../types';
import { CTRLPAY_TABS, TEAM_TAB } from '../utils/constants';

interface WalletWorkspaceProps {
    canManageTeam: boolean;
}

const WalletWorkspace = ({ canManageTeam }: WalletWorkspaceProps) => {
    const tabs = CTRLPAY_TABS.filter(({ key }) => canManageTeam || key !== TEAM_TAB);
    const [activeTab, setActiveTab] = useCtrlPayTab(tabs.map(({ key }) => key));

    useEffect(() => {
        window.scrollTo(0, 0);
        document.getElementById('myContainer')?.scrollTo(0, 0);
    }, [activeTab]);

    const content: Record<CtrlPayTab, ReactNode> = {
        dashboard: <DashboardTab canManageTeam={canManageTeam} onNavigate={setActiveTab} />,
        funds: <FundsTab />,
        users: <UsersTab />,
        transactions: <TransactionsTab />,
        statements: <StatementsTab />,
        settings: <SettingsTab />,
    };

    return (
        <div className="flex flex-col gap-6">
            <Tabs
                activeKey={activeTab}
                onChange={key => setActiveTab(key as CtrlPayTab)}
                items={tabs.map(({ key, label }) => ({ key, label }))}
                tabBarExtraContent={<IssuedByMswipe align="end" />}
                className="-mb-4"
            />
            <CtrlPayBoundary key={activeTab}>{content[activeTab]}</CtrlPayBoundary>
        </div>
    );
};

export default WalletWorkspace;
