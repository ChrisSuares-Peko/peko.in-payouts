import { ExclamationCircleOutlined } from '@ant-design/icons';
import { Flex, Typography } from 'antd';

import UsageBar from './UsageBar';
import { PostpaidSummaryAccount } from '../../types';
import { formatMoney } from '../../utils/applicationMeta';
import { SUMMARY_COLORS, usage } from '../../utils/summaryMeta';

const UsageBlock = ({ account }: { account: PostpaidSummaryAccount }) => {
    const { pct, pctLabel, barWidth, near } = usage(account);
    return (
        <Flex vertical gap={8}>
            <Flex wrap align="baseline" className="gap-x-2 gap-y-0.5">
                <Typography.Text className="text-2xl font-semibold leading-8">
                    {formatMoney(account.available)}
                </Typography.Text>
                <Typography.Text className="text-inkSoft">
                    {`available of ${formatMoney(account.creditLimit)}`}
                </Typography.Text>
            </Flex>
            <UsageBar
                barWidth={barWidth}
                near={near}
                ariaLabel={`${pctLabel} of your limit used`}
                valueNow={Math.round(pct)}
            />
            <Flex justify="space-between" gap={8}>
                <Typography.Text className="text-[13px] leading-5 text-inkSoft">
                    {`Used ${formatMoney(account.used)}`}
                </Typography.Text>
                <Typography.Text className="text-[13px] leading-5 text-inkSoft">
                    {pctLabel}
                </Typography.Text>
            </Flex>
        </Flex>
    );
};

export const NearNote = ({ pctLabel }: { pctLabel: string }) => (
    <Flex gap={8} align="start">
        <ExclamationCircleOutlined
            className="mt-0.5 text-base"
            style={{ color: SUMMARY_COLORS.amber }}
        />
        <Typography.Text className="text-[13px] leading-5 text-inkSoft">
            {`You’ve used ${pctLabel} of your limit. Pay early to free up credit for new purchases.`}
        </Typography.Text>
    </Flex>
);

export default UsageBlock;
