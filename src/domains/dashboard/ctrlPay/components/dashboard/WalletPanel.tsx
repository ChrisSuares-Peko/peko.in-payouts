import { Button, Skeleton, Typography } from 'antd';

import SectionCard, {
    ViewAllLink,
} from '@domains/dashboard/corporateCards/components/common/SectionCard';

import { WalletOverview } from '../../types';
import { formatDate, formatInr } from '../../utils/format';
import CapProgress from '../common/CapProgress';
import LoadFailed from '../common/LoadFailed';

const { Text } = Typography;

interface WalletPanelProps {
    overview: WalletOverview | null;
    isLoading: boolean;
    onLoadMoney: () => void;
    onViewAll: () => void;
    onRetry: () => void;
}

const WalletPanel = ({
    overview,
    isLoading,
    onLoadMoney,
    onViewAll,
    onRetry,
}: WalletPanelProps) => {
    const lastLoadCaption = (current: WalletOverview): string => {
        if (current.loadCount === null) return 'Could not load';
        if (!current.lastLoad) return 'No loads yet';
        return `${current.lastLoad.methodLabel} on ${formatDate(current.lastLoad.createdAt)}`;
    };

    const renderBody = () => {
        if (isLoading) return <Skeleton active paragraph={{ rows: 7 }} />;
        if (!overview) {
            return (
                <LoadFailed message="We could not load your wallet details." onRetry={onRetry} />
            );
        }
        return (
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                    <Text className="text-xs text-textBody">Available balance</Text>
                    <Text className="text-2xl font-semibold text-textHeadings xl:text-3xl">
                        {formatInr(overview.balance)}
                    </Text>
                </div>
                <Text className="text-xs leading-relaxed text-textGreyLight">
                    The prepaid balance of your business wallet. Mswipe holds it in a safeguarded
                    escrow account, separate from your bank.
                </Text>
                <CapProgress balance={overview.balance} />
                <div className="grid grid-cols-2 gap-4 border-t border-borderDivider pt-4">
                    <div className="flex flex-col gap-1">
                        <Text className="text-xs uppercase tracking-wide text-textGreyLight">
                            Loaded this month
                        </Text>
                        <Text className="text-sm font-medium text-textHeadings">
                            {overview.loadedThisMonth === null
                                ? '—'
                                : formatInr(overview.loadedThisMonth)}
                        </Text>
                        {overview.loadedThisMonth === null && (
                            <Text className="text-xs text-textGreyLight">Could not load</Text>
                        )}
                    </div>
                    <div className="flex flex-col gap-1">
                        <Text className="text-xs uppercase tracking-wide text-textGreyLight">
                            Last load
                        </Text>
                        <Text className="text-sm font-medium text-textHeadings">
                            {overview.lastLoad ? formatInr(overview.lastLoad.amount) : '—'}
                        </Text>
                        <Text className="text-xs text-textGreyLight">
                            {lastLoadCaption(overview)}
                        </Text>
                    </div>
                </div>
                <Button type="primary" block onClick={onLoadMoney} className="font-medium">
                    Load money
                </Button>
            </div>
        );
    };

    return (
        <SectionCard
            title="Wallet"
            action={<ViewAllLink onClick={onViewAll} />}
            bodyClassName="flex flex-col"
        >
            {renderBody()}
        </SectionCard>
    );
};

export default WalletPanel;
