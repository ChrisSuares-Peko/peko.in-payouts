import { Flex, Progress, Typography } from 'antd';

import whitelabel from '@src/whitelabel';

import { accountsLabel } from './overviewText';
import { AccountsCounts } from '../../../types/postpaid/accounts';
import { OverviewPortfolio } from '../../../types/postpaid/overview';
import { formatMoney } from '../../../utils/postpaid/money';
import { usedShare } from '../accounts/AccountStatCards';

const { Text, Title } = Typography;

export const billRunLine = ({ billRun }: OverviewPortfolio) =>
    `Bills are issued on each account’s own date: ${accountsLabel(billRun.dueToday)} today, ${accountsLabel(billRun.nextSevenDays)} in the next 7 days.`;

type PortfolioCardProps = {
    portfolio: OverviewPortfolio;
    accounts: AccountsCounts;
};

const PortfolioCard = ({ portfolio, accounts }: PortfolioCardProps) => {
    const share = usedShare(portfolio);
    return (
        <Flex
            vertical
            gap={12}
            component="section"
            aria-label="Portfolio"
            className="rounded-2xl border border-borderCard bg-white p-5"
        >
            <Title level={5} className="!mb-0 !text-base !font-semibold !text-textHeadings">
                Portfolio
            </Title>
            <Flex gap={24} wrap>
                <Flex vertical gap={2}>
                    <Text className="text-xs text-muted">Accounts</Text>
                    <Text className="text-sm font-medium text-textHeadings">
                        {accounts.all} · {accounts.active} active, {accounts.frozen} paused
                    </Text>
                </Flex>
                <Flex vertical gap={2}>
                    <Text className="text-xs text-muted">Total limit</Text>
                    <Text className="text-sm font-medium text-textHeadings">
                        {formatMoney(portfolio.totalLimit)}
                    </Text>
                </Flex>
            </Flex>
            <Flex vertical gap={4}>
                <Flex justify="space-between" gap={12}>
                    <Text className="text-xs text-textBody">
                        Used {formatMoney(portfolio.used)}
                    </Text>
                    <Text className="text-xs text-textBody">{share}%</Text>
                </Flex>
                <Progress
                    percent={Math.min(100, share)}
                    strokeColor={whitelabel.colors.primary}
                    showInfo={false}
                    aria-label="Limit usage"
                />
            </Flex>
            <Text className="text-xs text-muted">{billRunLine(portfolio)}</Text>
        </Flex>
    );
};

export default PortfolioCard;
