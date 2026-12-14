import { Skeleton, Typography } from 'antd';

import ProgressList from '@domains/dashboard/corporateCards/components/common/ProgressList';
import SectionCard from '@domains/dashboard/corporateCards/components/common/SectionCard';
import { cn } from '@domains/dashboard/corporateCards/utils/cn';
import { utilisationColor } from '@domains/dashboard/corporateCards/utils/dashboardMappers';
import { utilisationPercent } from '@domains/dashboard/corporateCards/utils/helpers';

import { PolicyLimits } from '../../types';
import { formatInr } from '../../utils/format';
import EmptyState from '../common/EmptyState';
import LoadFailed from '../common/LoadFailed';

const { Text } = Typography;

interface SpendingLimitsPanelProps {
    limits: PolicyLimits | null | undefined;
    isLoading: boolean;
    onRetry: () => void;
}

const amountOrDash = (amount: number | null, prefix = ''): string =>
    amount === null ? '—' : `${prefix}${formatInr(amount)}`;

const LimitRow = ({ label, value }: { label: string; value: string }) => (
    <li className="flex items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
        <Text className="text-sm font-medium text-textHeadings">{label}</Text>
        <Text className="whitespace-nowrap text-sm text-textBody">{value}</Text>
    </li>
);

const SpendingLimitsPanel = ({ limits, isLoading, onRetry }: SpendingLimitsPanelProps) => {
    const renderBody = () => {
        if (isLoading) return <Skeleton active paragraph={{ rows: 5 }} />;
        if (limits === undefined) {
            return (
                <LoadFailed message="We could not load your spending limits." onRetry={onRetry} />
            );
        }
        if (limits === null) {
            return (
                <EmptyState
                    title="No spending limits"
                    body="CTRLPay has not set a spending policy on this wallet."
                />
            );
        }
        const { perTransaction, monthly, monthSpent, noteAbove } = limits;
        const usage = monthly !== null && monthSpent !== null ? { monthly, monthSpent } : null;
        const percent = usage ? utilisationPercent(usage.monthSpent, usage.monthly) : 0;
        return (
            <div className="flex flex-col">
                {usage && (
                    <ProgressList
                        rows={[
                            {
                                key: 'month',
                                label: 'Spent this month',
                                valueText: `${formatInr(usage.monthSpent)} / ${formatInr(usage.monthly)}`,
                                percent,
                                color: utilisationColor(percent),
                            },
                        ]}
                    />
                )}
                <ul
                    className={cn(
                        'm-0 flex list-none flex-col divide-y divide-borderCard p-0',
                        usage && 'mt-4 border-t border-borderCard pt-4'
                    )}
                >
                    <LimitRow label="Per payment" value={amountOrDash(perTransaction, 'Up to ')} />
                    <LimitRow label="Note needed above" value={amountOrDash(noteAbove)} />
                    {!usage && <LimitRow label="Per month" value={amountOrDash(monthly)} />}
                </ul>
            </div>
        );
    };

    return (
        <SectionCard
            title="Spending limits"
            subtitle="This month against the wallet's monthly limit"
            bodyClassName="flex flex-col"
        >
            {renderBody()}
        </SectionCard>
    );
};

export default SpendingLimitsPanel;
