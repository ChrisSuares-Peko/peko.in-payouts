import { Divider, Flex, Typography } from 'antd';

import StatementTable from './StatementTable';
import { BilledTo } from '../../hooks/useBilledTo';
import { PostpaidStatement } from '../../types';
import { formatDate, formatMoney } from '../../utils/applicationMeta';
import { shortPeriodLabel } from '../../utils/billMeta';
import { toPaise } from '../../utils/walletMeta';

const { Text, Title } = Typography;

type StatementDocumentProps = {
    statement: PostpaidStatement;
    billedTo: BilledTo;
};

const SummaryRow = ({
    label,
    value,
    strong = false,
}: {
    label: string;
    value: string;
    strong?: boolean;
}) => (
    <Flex justify="space-between" align="baseline" gap={16}>
        <Text className="text-sm leading-[22px] text-inkMuted">{label}</Text>
        <Text
            className={`text-right text-sm leading-[22px] text-ink ${strong ? 'font-semibold' : ''}`}
        >
            {value}
        </Text>
    </Flex>
);

const StatementDocument = ({ statement, billedTo }: StatementDocumentProps) => {
    const { bill, summary } = statement;
    const name = billedTo.name || statement.billedTo.name || '-';
    const gstin = billedTo.gstin || statement.billedTo.gstin;

    return (
        <Flex
            vertical
            gap={24}
            className="mx-auto w-full max-w-[860px] rounded-2xl border border-lineLight bg-white p-10"
        >
            <Flex justify="space-between" gap={24} wrap>
                <Flex vertical gap={4}>
                    <Title
                        level={3}
                        className="!mb-0 !text-3xl !font-semibold !leading-[38px] !text-ink"
                    >
                        Monthly statement
                    </Title>
                    <Text className="text-sm font-semibold leading-[22px] text-ink">
                        {shortPeriodLabel(bill)}
                    </Text>
                    <Text className="text-sm leading-[22px] text-ink">
                        Payment due date: {formatDate(bill.dueDate)}
                    </Text>
                </Flex>
                <Flex vertical align="end" gap={12}>
                    <Text className="text-[32px] font-bold leading-9 text-[#111111]">Peko</Text>
                    <Flex vertical align="end">
                        <Text className="text-sm font-semibold leading-[22px] text-ink">From</Text>
                        <Text className="text-sm leading-[22px] text-inkMuted">
                            {statement.from.name}
                        </Text>
                        <Text className="text-sm leading-[22px] text-inkMuted">
                            {statement.from.website}
                        </Text>
                    </Flex>
                </Flex>
            </Flex>
            <Divider className="my-0" />
            <Flex gap={24} wrap>
                <Flex vertical className="flex-[1_1_260px]">
                    <Text className="text-sm font-semibold leading-[22px] text-ink">Billed to</Text>
                    <Text className="text-sm leading-[22px] text-ink">{name}</Text>
                    {billedTo.addressLines.map(line => (
                        <Text key={line} className="text-sm leading-[22px] text-inkMuted">
                            {line}
                        </Text>
                    ))}
                    {gstin && (
                        <Text className="text-sm leading-[22px] text-inkMuted">GSTIN {gstin}</Text>
                    )}
                </Flex>
                <Flex vertical gap={4} className="flex-[1_1_260px]">
                    <Text className="text-sm font-semibold leading-[22px] text-ink">
                        Account summary
                    </Text>
                    <SummaryRow label="New charges" value={formatMoney(summary.newCharges)} />
                    {toPaise(summary.creditApplied) > 0 && (
                        <SummaryRow
                            label="Credit balance applied"
                            value={`-${formatMoney(summary.creditApplied)}`}
                        />
                    )}
                    <SummaryRow label="Bill total" value={formatMoney(summary.totalAmount)} />
                    {summary.paymentsReceived.map(payment => (
                        <SummaryRow
                            key={`${payment.date}-${payment.amount}`}
                            label={`Payment received, ${formatDate(payment.date)}`}
                            value={`-${formatMoney(payment.amount)}`}
                        />
                    ))}
                    {summary.adjustments.map(adjustment => (
                        <SummaryRow
                            key={`${adjustment.date}-${adjustment.type}-${adjustment.amount}`}
                            label={`${adjustment.type === 'refund' ? 'Refund' : 'Adjustment'}, ${formatDate(adjustment.date)}`}
                            value={`${adjustment.credit ? '-' : ''}${formatMoney(adjustment.amount)}`}
                        />
                    ))}
                    <SummaryRow label="Amount due" value={formatMoney(summary.amountDue)} strong />
                    {toPaise(summary.creditCarried) > 0 && (
                        <SummaryRow
                            label="Credit carried to your next bill"
                            value={formatMoney(summary.creditCarried)}
                        />
                    )}
                </Flex>
            </Flex>
            <Divider className="my-0" />
            <Title level={5} className="!mb-0 !text-base !font-semibold !leading-6 !text-ink">
                Transaction details
            </Title>
            <StatementTable statement={statement} />
            <Flex vertical gap={8} className="ml-auto w-full max-w-[320px]">
                <SummaryRow label="Subtotal" value={formatMoney(statement.subtotal)} />
                <SummaryRow label="Late fee" value={formatMoney(statement.lateFee)} />
                <Divider className="my-0" />
                <Flex justify="space-between" gap={16}>
                    <Text className="text-base leading-[22px] text-ink">Total due</Text>
                    <Text className="text-base font-semibold leading-[22px] text-ink">
                        {formatMoney(statement.totalDue)}
                    </Text>
                </Flex>
            </Flex>
            <Text className="text-center text-sm leading-[22px] text-ink">
                Pay by {formatDate(bill.dueDate)}. A late payment pauses Postpaid and can lower your
                credit limit.
            </Text>
        </Flex>
    );
};

export default StatementDocument;
