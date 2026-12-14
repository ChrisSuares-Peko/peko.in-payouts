import { PlusOutlined } from '@ant-design/icons';
import { Button, Skeleton, Typography } from 'antd';

import bankIcon from '../../assets/bank.svg';
import walletMoneyIcon from '../../assets/wallet-money.svg';
import { WalletOverview } from '../../types';
import { VPA_PENDING_LABEL } from '../../utils/constants';
import { countLabel, formatDate, formatInr } from '../../utils/format';
import CapProgress from '../common/CapProgress';
import LoadFailed from '../common/LoadFailed';

const { Text } = Typography;

interface FundsSummaryProps {
    overview: WalletOverview | null;
    isLoading: boolean;
    onRetry: () => void;
    onLoadMoney: () => void;
}

const FundsSummary = ({ overview, isLoading, onRetry, onLoadMoney }: FundsSummaryProps) => {
    const renderBody = () => {
        if (isLoading) return <Skeleton active paragraph={{ rows: 3 }} />;
        if (!overview) {
            return (
                <LoadFailed message="We could not load your wallet details." onRetry={onRetry} />
            );
        }
        return (
            <>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-savingsTagLightBg">
                        <span className="flex size-9 items-center justify-center rounded-full bg-white">
                            <img src={walletMoneyIcon} alt="" className="h-5 w-5" />
                        </span>
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <Text className="text-xs text-textGreyLight">Available balance</Text>
                        <Text className="text-2xl font-semibold text-textHeadings">
                            {formatInr(overview.balance)}
                        </Text>
                        <CapProgress
                            balance={overview.balance}
                            label="cap"
                            barClassName="mt-1 h-1.5 max-w-[280px]"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-6 sm:border-l sm:border-borderDivider sm:pl-6">
                        <div className="flex flex-col gap-1">
                            <Text className="text-xs uppercase tracking-wide text-textGreyLight">
                                Loaded so far
                            </Text>
                            <Text className="text-sm font-medium text-textHeadings">
                                {overview.loadedTotal === null
                                    ? '—'
                                    : formatInr(overview.loadedTotal)}
                            </Text>
                            <Text className="text-xs text-textGreyLight">
                                {overview.loadCount === null
                                    ? 'Could not load'
                                    : countLabel(overview.loadCount, 'load')}
                            </Text>
                        </div>
                        <div className="flex flex-col gap-1">
                            <Text className="text-xs uppercase tracking-wide text-textGreyLight">
                                Last load
                            </Text>
                            <Text className="text-sm font-medium text-textHeadings">
                                {overview.lastLoad ? formatDate(overview.lastLoad.createdAt) : '—'}
                            </Text>
                            {overview.whitelistedAccountCount !== null && (
                                <Text className="text-xs text-textGreyLight">
                                    {countLabel(
                                        overview.whitelistedAccountCount,
                                        'whitelisted account'
                                    )}
                                </Text>
                            )}
                        </div>
                    </div>
                </div>
                <div className="flex flex-col gap-3 rounded-xl border border-borderCard bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-2">
                        <img src={bankIcon} alt="" className="h-4 w-4 shrink-0" />
                        <div className="flex min-w-0 flex-col">
                            <Text className="text-xs text-textGreyLight">Wallet UPI ID</Text>
                            {overview.vpa ? (
                                <>
                                    <Text
                                        className="break-all text-sm font-semibold text-textHeadings"
                                        copyable={{ text: overview.vpa }}
                                    >
                                        {overview.vpa}
                                    </Text>
                                    <Text className="text-xs text-textGreyLight">
                                        Pay this ID from a whitelisted account to load by UPI
                                    </Text>
                                </>
                            ) : (
                                <Text className="text-sm font-medium text-textOrange">
                                    {VPA_PENDING_LABEL}
                                </Text>
                            )}
                        </div>
                    </div>
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={onLoadMoney}
                        className="shrink-0 font-medium"
                    >
                        Load money
                    </Button>
                </div>
            </>
        );
    };

    return (
        <div className="flex flex-col gap-4 rounded-2xl border border-borderCard bg-surfaceGray p-5">
            {renderBody()}
        </div>
    );
};

export default FundsSummary;
