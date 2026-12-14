import { ReactNode } from 'react';

import { PieChartOutlined } from '@ant-design/icons';
import { Flex, Progress, Typography } from 'antd';

import { DetailStat, SectionCard } from '@components/molecular/postpaidUi';
import whitelabel from '@src/whitelabel';

import { PostpaidWallet } from '../../types';
import { formatDate, formatMoney } from '../../utils/applicationMeta';
import { monthLabel, percentUsed, usedOf } from '../../utils/walletMeta';

type CurrentMonthCardProps = {
    wallet: PostpaidWallet;
    actions?: ReactNode;
};

const CurrentMonthCard = ({ wallet, actions }: CurrentMonthCardProps) => {
    const { currentMonth } = wallet;
    const percent = percentUsed(wallet);
    return (
        <SectionCard>
            <Flex align="center" gap={24} wrap>
                <Flex
                    align="center"
                    justify="center"
                    className="size-24 shrink-0 rounded-2xl bg-bgGray text-[40px] text-brandColor"
                >
                    <PieChartOutlined />
                </Flex>
                <Flex vertical gap={8} className="min-w-0 flex-[1_1_320px]">
                    <DetailStat
                        label="Current bill so far"
                        value={formatMoney(currentMonth.amount)}
                        size="lg"
                    />
                    <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                        {monthLabel(currentMonth.billMonth)} bill. It closes on{' '}
                        {formatDate(currentMonth.periodEnd)}, is issued on{' '}
                        {formatDate(currentMonth.issueDate)} and is due on{' '}
                        {formatDate(currentMonth.dueDate)}.
                    </Typography.Text>
                    <Flex vertical gap={4} className="w-full max-w-[520px]">
                        <Progress
                            percent={percent}
                            strokeColor={whitelabel.colors.primary}
                            format={value => `${value}%`}
                            aria-label="Credit used"
                        />
                        <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                            Used {formatMoney(usedOf(wallet))} of {formatMoney(wallet.creditLimit)}
                        </Typography.Text>
                    </Flex>
                </Flex>
                {actions}
            </Flex>
        </SectionCard>
    );
};

export default CurrentMonthCard;
