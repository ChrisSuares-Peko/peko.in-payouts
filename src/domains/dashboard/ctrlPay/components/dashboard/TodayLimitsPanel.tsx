import { Skeleton, Typography } from 'antd';

import SectionCard from '@domains/dashboard/corporateCards/components/common/SectionCard';
import { utilisationPercent } from '@domains/dashboard/corporateCards/utils/helpers';

import { DailyLimit } from '../../types';
import { countLabel, formatInr, formatInrWhole } from '../../utils/format';
import LoadFailed from '../common/LoadFailed';
import UsageGauge from '../common/UsageGauge';

const { Text } = Typography;

interface TodayLimitsPanelProps {
    limits: DailyLimit[] | undefined;
    isLoading: boolean;
    onRetry: () => void;
}

const LimitColumn = ({ limit }: { limit: DailyLimit }) => {
    const { label, amountLeft, countLeft, amountCap, countCap } = limit;
    const cap = amountCap !== null && amountCap > 0 ? amountCap : null;
    return (
        <div className="flex flex-col items-center gap-2 text-center">
            <Text className="text-xs text-textGreyLight">{label}</Text>
            {cap !== null && (
                <UsageGauge percent={utilisationPercent(Math.max(0, cap - amountLeft), cap)} />
            )}
            <Text className="text-xs font-medium text-textHeadings">
                {formatInr(amountLeft)} left
            </Text>
            <Text className="text-[11px] text-textGreyLight">
                {countCap !== null && countCap > 0
                    ? `${countLeft} of ${countCap} payments left`
                    : `${countLabel(countLeft, 'payment')} left`}
            </Text>
            {cap !== null && (
                <Text className="text-[11px] text-textGreyLight">of {formatInrWhole(cap)} cap</Text>
            )}
        </div>
    );
};

const TodayLimitsPanel = ({ limits, isLoading, onRetry }: TodayLimitsPanelProps) => {
    const renderBody = () => {
        if (isLoading) return <Skeleton active paragraph={{ rows: 4 }} />;
        if (!limits) {
            return <LoadFailed message="We could not load today's limits." onRetry={onRetry} />;
        }
        return (
            <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-2">
                    {limits.map(limit => (
                        <LimitColumn key={limit.key} limit={limit} />
                    ))}
                </div>
                <Text className="text-xs text-textGreyLight">
                    Set by the issuer for the wallet as a whole.
                </Text>
            </div>
        );
    };

    return (
        <SectionCard
            title="Today's limits"
            subtitle="Wallet-level daily allowances"
            bodyClassName="flex flex-col"
        >
            {renderBody()}
        </SectionCard>
    );
};

export default TodayLimitsPanel;
