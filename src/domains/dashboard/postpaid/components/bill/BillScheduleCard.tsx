import { ClockCircleOutlined } from '@ant-design/icons';
import { Divider, Flex, Typography } from 'antd';

import { SectionCard, StatusTag } from '@components/molecular/postpaidUi';

import { BillDetail } from '../../types';
import { formatDate, formatMoney } from '../../utils/applicationMeta';

type Milestone = { date: string; label: string; tone: 'brand' | 'grey' | 'amber' };

const DOT_CLASS: Record<Milestone['tone'], string> = {
    brand: 'bg-brandColor',
    grey: 'bg-[#BFBFBF]',
    amber: 'bg-[#FAAD14]',
};

const milestonesOf = (bill: BillDetail): Milestone[] => {
    const { schedule } = bill;
    // Autopay is not offered for now; the autopay timeline stays here for when it returns.
    // const lastRetry = schedule.retries[schedule.retries.length - 1];
    // if (bill.autopayEnabled) {
    //     return [
    //         { date: formatDate(schedule.chargeOn), label: 'Autopay charge', tone: 'brand' },
    //         ...(schedule.retries[0]
    //             ? [{ date: formatDate(schedule.retries[0]), label: 'Retry if it fails', tone: 'grey' as const }]
    //             : []),
    //         ...(lastRetry && schedule.retries.length > 1
    //             ? [{ date: formatDate(lastRetry), label: 'Last retry', tone: 'grey' as const }]
    //             : []),
    //         { date: `After ${formatDate(schedule.pausesAfter)}`, label: 'Postpaid pauses', tone: 'amber' },
    //     ];
    // }
    return [
        { date: formatDate(schedule.chargeOn), label: 'Payment due', tone: 'brand' },
        { date: formatDate(schedule.pausesAfter), label: 'Grace period ends', tone: 'grey' },
        {
            date: `After ${formatDate(schedule.pausesAfter)}`,
            label: 'Postpaid pauses',
            tone: 'amber',
        },
    ];
};

const BillScheduleCard = ({ bill }: { bill: BillDetail }) => {
    // const autopay = bill.autopayEnabled;
    // const card = bill.autopayCard;
    // const title = autopay
    //     ? `Autopay on ${formatDate(bill.schedule.chargeOn)}`
    //     : `Pay by ${formatDate(bill.schedule.chargeOn)} by bank transfer`;
    // const description = autopay
    //     ? `We’ll charge this bill to ${card ? `${card.cardBrand || 'your card'} •• ${card.last4 || '••••'}` : 'your card mandate'}. Make sure the card can cover it.`
    //     : 'Transfer the amount due and submit the payment reference. Our team verifies it and closes the bill.';
    const title = `Pay by ${formatDate(bill.schedule.chargeOn)} by bank transfer`;
    const description =
        'Transfer the amount due and submit the payment reference. Our team verifies it and closes the bill.';

    return (
        <SectionCard bodyClassName="px-6 py-5" gap={20}>
            <Flex align="center" gap={16} wrap>
                <Flex
                    align="center"
                    justify="center"
                    className="size-12 shrink-0 rounded-xl bg-noteWarningBg text-xl text-[#FAAD14]"
                >
                    <ClockCircleOutlined />
                </Flex>
                <Flex vertical className="min-w-0 flex-[1_1_260px]">
                    <Typography.Text className="text-base font-semibold leading-6 text-ink">
                        {title}
                    </Typography.Text>
                    <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                        {description}
                    </Typography.Text>
                </Flex>
                <Flex vertical align="end" gap={4}>
                    <Typography.Text className="text-xl font-semibold leading-7 text-ink">
                        {formatMoney(bill.amountDue)}
                    </Typography.Text>
                    {/* <StatusTag tone="info" label={autopay ? 'Scheduled' : 'Bank transfer'} /> */}
                    <StatusTag tone="info" label="Bank transfer" />
                </Flex>
            </Flex>
            <Divider className="my-0" />
            <Flex>
                {milestonesOf(bill).map(milestone => (
                    <Flex
                        key={milestone.label}
                        vertical
                        align="center"
                        gap={4}
                        className="min-w-0 flex-1 text-center"
                    >
                        <Flex className="h-0.5 w-full bg-lineSoft" />
                        <Flex className={`size-2.5 rounded-full ${DOT_CLASS[milestone.tone]}`} />
                        <Typography.Text className="text-sm font-semibold leading-[22px] text-ink">
                            {milestone.date}
                        </Typography.Text>
                        <Typography.Text className="text-[13px] leading-5 text-inkMuted">
                            {milestone.label}
                        </Typography.Text>
                    </Flex>
                ))}
            </Flex>
        </SectionCard>
    );
};

export default BillScheduleCard;
