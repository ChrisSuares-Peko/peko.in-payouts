import { CalendarOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { Flex, Progress, Tag, Typography } from 'antd';

import { PostpaidSummaryAccount, PostpaidSummaryBill } from '../../types';
import { StatusTone, formatMoney } from '../../utils/applicationMeta';
import { SUMMARY_COLORS } from '../../utils/summaryMeta';
import { monthName, serviceLabelOf } from '../../utils/walletMeta';
import StatusTag from '../common/StatusTag';

type BillPanelProps = {
    bill: PostpaidSummaryBill;
    tag: { tone: StatusTone; label: string };
    line: string;
};

export const BillPanel = ({ bill, tag, line }: BillPanelProps) => (
    <Flex vertical gap={6} className="rounded-xl bg-surfaceGray p-[14px]">
        <Flex wrap align="center" className="gap-x-2 gap-y-1.5">
            <CalendarOutlined className="text-base text-muted" />
            <Typography.Text className="font-medium">
                {`${monthName(bill.billMonth)} bill`}
            </Typography.Text>
            <StatusTag tone={tag.tone} label={tag.label} />
            <Typography.Text className="ml-auto font-semibold">
                {formatMoney(bill.amountDue)}
            </Typography.Text>
        </Flex>
        <Typography.Text className="text-[13px] leading-5 text-inkSoft">{line}</Typography.Text>
    </Flex>
);

export const MonthLine = ({ month }: { month: PostpaidSummaryAccount['currentMonth'] }) => (
    <Flex justify="space-between" align="center" gap={12}>
        <Flex vertical>
            <Typography.Text>{`${monthName(month.billMonth)} bill so far`}</Typography.Text>
            <Typography.Text className="text-xs leading-5 text-muted">
                {month.transactionCount === 1
                    ? '1 transaction'
                    : `${month.transactionCount} transactions`}
            </Typography.Text>
        </Flex>
        <Typography.Text className="font-semibold">{formatMoney(month.amount)}</Typography.Text>
    </Flex>
);

const VISIBLE_CHIPS = 3;

const CHIP_CLASS =
    'm-0 h-[26px] rounded-full border-lineLight bg-white px-2.5 text-xs leading-6 text-inkSoft';

export const ServiceChips = ({ services }: { services: string[] }) => {
    if (!services.length) return null;
    const more = services.length - VISIBLE_CHIPS;
    return (
        <Flex wrap align="center" gap={6}>
            <Typography.Text className="text-xs leading-5 text-muted">Use it for</Typography.Text>
            <Flex wrap gap={6} role="list" aria-label="Services">
                {services.slice(0, VISIBLE_CHIPS).map(key => (
                    <Tag key={key} role="listitem" className={CHIP_CLASS}>
                        {serviceLabelOf(key)}
                    </Tag>
                ))}
            </Flex>
            {more > 0 && <Tag className={CHIP_CLASS}>{`+${more} more`}</Tag>}
        </Flex>
    );
};

type StepSegmentsProps = { total: number; done: number; label: string };

export const StepSegments = ({ total, done, label }: StepSegmentsProps) => (
    <Flex vertical gap={6}>
        <Flex gap={4} role="img" aria-label={label}>
            {Array.from({ length: total }, (_, index) => (
                <Progress
                    key={index}
                    percent={index < done ? 100 : 0}
                    showInfo={false}
                    size={{ height: 6 }}
                    strokeColor={SUMMARY_COLORS.stepDone}
                    trailColor={SUMMARY_COLORS.track}
                    className="m-0 flex flex-1"
                    aria-hidden
                />
            ))}
        </Flex>
        <Typography.Text className="text-[13px] leading-[21px] text-inkSoft">
            {label}
        </Typography.Text>
    </Flex>
);

type NoticePanelProps = {
    tone: 'error' | 'warning';
    title: string;
    children: string;
};

export const NoticePanel = ({ tone, title, children }: NoticePanelProps) => {
    const error = tone === 'error';
    return (
        <Flex
            role="status"
            wrap
            align="start"
            gap={12}
            className={`rounded-xl border border-solid px-4 py-3 ${error ? '' : 'border-noteWarningBorder bg-noteWarningBg'}`}
            style={
                error
                    ? {
                          backgroundColor: SUMMARY_COLORS.errorPanel,
                          borderColor: SUMMARY_COLORS.errorBorder,
                      }
                    : undefined
            }
        >
            <ExclamationCircleOutlined
                className={`mt-[3px] text-base ${error ? 'text-brandColor' : ''}`}
                style={error ? undefined : { color: SUMMARY_COLORS.amber }}
            />
            <Flex vertical gap={2} className="min-w-0 flex-[1_1_200px]">
                <Typography.Text className="font-medium">{title}</Typography.Text>
                <Typography.Text className="text-inkSoft">{children}</Typography.Text>
            </Flex>
        </Flex>
    );
};
