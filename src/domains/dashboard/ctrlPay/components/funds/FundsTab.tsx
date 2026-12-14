import { useState } from 'react';

import { Tabs } from 'antd';

import BankAccountsPanel from './BankAccountsPanel';
import FundsSummary from './FundsSummary';
import LoadHistoryTable from './LoadHistoryTable';
import { getWalletOverview } from '../../api/ctrlPayApi';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import LoadMoneyModal from '../common/LoadMoneyModal';
import TabHeader from '../common/TabHeader';

const FundsTab = () => {
    const { data: overview, isLoading, refresh, retry } = useCtrlPayResource(getWalletOverview);
    const [isLoadMoneyOpen, setIsLoadMoneyOpen] = useState(false);

    return (
        <div className="flex flex-col gap-6">
            <TabHeader
                title="Funds"
                description="Load the wallet from a whitelisted bank account or by UPI, and choose which accounts may fund it."
            />

            <FundsSummary
                overview={overview}
                isLoading={isLoading}
                onRetry={retry}
                onLoadMoney={() => setIsLoadMoneyOpen(true)}
            />

            <Tabs
                defaultActiveKey="history"
                destroyOnHidden
                items={[
                    { key: 'history', label: 'Load history', children: <LoadHistoryTable /> },
                    {
                        key: 'accounts',
                        label: 'Bank accounts',
                        children: <BankAccountsPanel onAccountsChange={refresh} />,
                    },
                ]}
            />

            {overview && (
                <LoadMoneyModal
                    open={isLoadMoneyOpen}
                    onClose={() => setIsLoadMoneyOpen(false)}
                    vpa={overview.vpa}
                />
            )}
        </div>
    );
};

export default FundsTab;
