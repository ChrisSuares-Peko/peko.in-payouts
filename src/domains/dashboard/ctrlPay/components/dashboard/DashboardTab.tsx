import { ReactNode, useState } from 'react';

import { ShoppingOutlined } from '@ant-design/icons';
import { Flex, Skeleton, Typography } from 'antd';

import ProgressList from '@domains/dashboard/corporateCards/components/common/ProgressList';
import SectionCard, {
    ViewAllLink,
} from '@domains/dashboard/corporateCards/components/common/SectionCard';
import { categoryColor } from '@domains/dashboard/corporateCards/utils/dashboardMappers';
import { StatItem } from '@domains/dashboard/corporateCards/utils/types';

import AppPromoCard from './AppPromoCard';
import RecentActivityList from './RecentActivityList';
import SpendingLimitsPanel from './SpendingLimitsPanel';
import TodayLimitsPanel from './TodayLimitsPanel';
import WalletPanel from './WalletPanel';
import {
    getDashboardSummary,
    getRecentTransactions,
    getWalletOverview,
} from '../../api/ctrlPayApi';
import { fetchMembers } from '../../api/teamApi';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import { CtrlPayTab, DashboardSummary } from '../../types';
import { TeamMember } from '../../types/team';
import { MAX_WHITELISTED_ACCOUNTS, WALLET_CAP } from '../../utils/constants';
import { countLabel, formatDate, formatInr, formatInrWhole } from '../../utils/format';
import { isAwaitingActivation } from '../../utils/team';
import EmptyState from '../common/EmptyState';
import LoadFailed from '../common/LoadFailed';
import LoadMoneyModal from '../common/LoadMoneyModal';
import StatGrid from '../common/StatGrid';
import TabHeader from '../common/TabHeader';

const { Text } = Typography;

const UNAVAILABLE = { value: '—', caption: 'Could not load' };

const noMembers = (): Promise<TeamMember[] | null> => Promise.resolve(null);

interface DashboardTabProps {
    canManageTeam: boolean;
    onNavigate: (tab: CtrlPayTab) => void;
}

const DashboardTab = ({ canManageTeam, onNavigate }: DashboardTabProps) => {
    const {
        data: summary,
        isLoading: summaryLoading,
        retry: retrySummary,
    } = useCtrlPayResource(getDashboardSummary);
    const {
        data: overview,
        isLoading: overviewLoading,
        retry: retryOverview,
    } = useCtrlPayResource(getWalletOverview);
    const {
        data: recent,
        isLoading: recentLoading,
        retry: retryRecent,
    } = useCtrlPayResource(getRecentTransactions);
    const { data: members, isLoading: membersLoading } = useCtrlPayResource<TeamMember[] | null>(
        canManageTeam ? fetchMembers : noMembers
    );
    const [isLoadMoneyOpen, setIsLoadMoneyOpen] = useState(false);

    const activeUsersStat: StatItem = {
        key: 'users',
        icon: 'members',
        tone: 'mint',
        label: 'Active users',
        ...(members
            ? {
                  value: `${members.filter(member => member.status === 'Active').length}/${members.length}`,
                  caption: `${members.filter(isAwaitingActivation).length} pending activation`,
              }
            : UNAVAILABLE),
    };

    const loadedStat: StatItem = {
        key: 'loaded',
        icon: 'reimbursement',
        tone: 'mint',
        label: 'This month loaded',
        ...(overview && overview.loadedThisMonth !== null
            ? {
                  value: formatInr(overview.loadedThisMonth),
                  caption: overview.lastLoad
                      ? `Last load on ${formatDate(overview.lastLoad.createdAt)}`
                      : 'No loads yet',
              }
            : UNAVAILABLE),
    };

    const stats: StatItem[] = [
        {
            key: 'balance',
            icon: 'bank',
            tone: 'cream',
            label: 'Wallet balance',
            ...(overview
                ? {
                      value: formatInr(overview.balance),
                      caption: `of the ${formatInrWhole(WALLET_CAP)} cap`,
                  }
                : UNAVAILABLE),
        },
        {
            key: 'spent',
            icon: 'spend',
            tone: 'lilac',
            label: 'This month spent',
            ...(summary
                ? {
                      value: formatInr(summary.spentThisMonth),
                      caption: countLabel(summary.spendCount, 'transaction'),
                  }
                : UNAVAILABLE),
        },
        canManageTeam ? activeUsersStat : loadedStat,
        {
            key: 'accounts',
            icon: 'card',
            tone: 'lavender',
            label: 'Funding accounts',
            ...(overview && overview.whitelistedAccountCount !== null
                ? {
                      value: `${overview.whitelistedAccountCount}/${MAX_WHITELISTED_ACCOUNTS}`,
                      caption: 'Bank accounts whitelisted',
                  }
                : UNAVAILABLE),
        },
    ];

    const renderSummary = (render: (loaded: DashboardSummary) => ReactNode) => {
        if (summaryLoading) return <Skeleton active paragraph={{ rows: 5 }} />;
        if (!summary) {
            return (
                <LoadFailed
                    message="We could not load this month's activity."
                    onRetry={retrySummary}
                />
            );
        }
        return render(summary);
    };

    const renderRecent = () => {
        if (recentLoading) return <Skeleton active paragraph={{ rows: 5 }} />;
        if (!recent) {
            return (
                <LoadFailed
                    message="We could not load recent transactions."
                    onRetry={retryRecent}
                />
            );
        }
        return <RecentActivityList transactions={recent} />;
    };

    return (
        <div className="flex flex-col gap-6">
            <TabHeader
                title="CTRLPay Dashboard"
                description="Balance, spends and loads on the company wallet."
            />

            <StatGrid
                stats={stats}
                isLoading={summaryLoading || overviewLoading || membersLoading}
            />

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(340px,32%)]">
                <div className="grid grid-cols-1 content-start gap-6 md:grid-cols-2">
                    <WalletPanel
                        overview={overview}
                        isLoading={overviewLoading}
                        onLoadMoney={() => setIsLoadMoneyOpen(true)}
                        onViewAll={() => onNavigate('funds')}
                        onRetry={retryOverview}
                    />

                    <SectionCard
                        title="Top payees"
                        subtitle="This month, by payee"
                        bodyClassName="flex flex-col"
                        action={<ViewAllLink onClick={() => onNavigate('transactions')} />}
                    >
                        {renderSummary(loaded =>
                            loaded.topPayees.length === 0 ? (
                                <EmptyState
                                    title="Nothing spent this month"
                                    body="Payee totals build up as you pay at UPI QRs."
                                />
                            ) : (
                                <ProgressList
                                    rows={loaded.topPayees.map((payee, index) => ({
                                        key: payee.name,
                                        label: payee.name,
                                        icon: <ShoppingOutlined />,
                                        valueText: `${formatInr(payee.amount)} (${payee.percent}%)`,
                                        percent: payee.percent,
                                        color: categoryColor(index),
                                    }))}
                                />
                            )
                        )}
                    </SectionCard>

                    <SpendingLimitsPanel
                        limits={overview ? overview.policyLimits : undefined}
                        isLoading={overviewLoading}
                        onRetry={retryOverview}
                    />

                    <TodayLimitsPanel
                        limits={overview?.dailyLimits}
                        isLoading={overviewLoading}
                        onRetry={retryOverview}
                    />
                </div>

                <div className="flex flex-col justify-between gap-8 rounded-2xl bg-surfaceGray px-3 py-6 sm:px-4 md:grid md:grid-cols-2 xl:flex">
                    <section className="flex min-w-0 flex-col gap-4 px-2 sm:px-4 md:gap-8 md:pr-0 xl:pr-4">
                        <Flex align="center" justify="space-between" gap={12}>
                            <Text className="text-sm font-medium text-textHeadings md:text-lg">
                                Recent Transactions
                            </Text>
                            <ViewAllLink onClick={() => onNavigate('transactions')} />
                        </Flex>
                        {renderRecent()}
                    </section>

                    <AppPromoCard className="md:self-end" />
                </div>
            </div>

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

export default DashboardTab;
