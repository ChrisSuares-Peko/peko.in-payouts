import { Flex, Progress, Typography } from 'antd';

import whitelabel from '@src/whitelabel';

import { PostpaidAccountDetail } from '../../../types/postpaid/accounts';
import { formatMoney } from '../../../utils/postpaid/money';
import ReviewCard from '../applications/ReviewCard';

const { Text } = Typography;

const HOLD_BAR = '#FF9F9F';

const share = (value: string | number, limit: string | number) => {
    const total = Number(limit);
    return total ? Math.min(100, (Number(value) / total) * 100) : 0;
};

const AccountUsageCard = ({ detail }: { detail: PostpaidAccountDetail }) => {
    const used = share(detail.usedAmount, detail.creditLimit);
    const held = share(detail.holdAmount, detail.creditLimit);
    return (
        <ReviewCard title="Usage" className="h-full">
            <Flex vertical gap={2}>
                <Text className="text-2xl font-semibold text-textHeadings">
                    {formatMoney(detail.available)}
                </Text>
                <Text className="text-sm text-textBody">
                    available of {formatMoney(detail.creditLimit)}
                </Text>
            </Flex>
            <Progress
                percent={Math.min(100, used + held)}
                success={{ percent: used, strokeColor: whitelabel.colors.primary }}
                strokeColor={HOLD_BAR}
                showInfo={false}
                aria-label="Limit usage"
            />
            <Flex gap={16} wrap>
                <Text className="text-xs text-textBody">Used {formatMoney(detail.usedAmount)}</Text>
                <Text className="text-xs text-textBody">
                    On hold {formatMoney(detail.holdAmount)}
                </Text>
                <Text className="text-xs text-textBody">
                    Available {formatMoney(detail.available)}
                </Text>
            </Flex>
            <Flex gap={16} wrap>
                <Text className="text-xs font-medium text-textHeadings">
                    Total due {formatMoney(detail.totalDue)}
                </Text>
                {Number(detail.creditBalance) > 0 && (
                    <Text className="text-xs text-textBody">
                        Credit balance {formatMoney(detail.creditBalance)}
                    </Text>
                )}
            </Flex>
        </ReviewCard>
    );
};

export default AccountUsageCard;
