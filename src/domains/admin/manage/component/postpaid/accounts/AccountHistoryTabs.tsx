import { Button, Flex, Table, Tabs, Typography } from 'antd';

import { StatusTag, StatusTone } from '@components/molecular/statusTag';
import { formatShortDate, formatShortDateTime } from '@utils/dateFormat';

import {
    CREDIT_TRANSACTION_TYPES,
    HISTORY_PAGE_SIZE,
    SERVER_HISTORY_CAP,
    TRANSACTION_STATUS_LABELS,
    TRANSACTION_TYPE_LABELS,
    billMonthLabel,
    billPeriodLabel,
    billStatusMeta,
    isWaivableFee,
    waivedFeeIds,
} from './statusMeta';
import {
    AccountBill,
    AccountPayment,
    AccountTransaction,
    PostpaidAccountDetail,
} from '../../../types/postpaid/accounts';
import { formatCredit, formatMoney } from '../../../utils/postpaid/money';
import ReviewCard from '../applications/ReviewCard';
import { paymentStatusMeta } from '../payments/statusMeta';

const { Text } = Typography;

const month = (value: string | null) => billMonthLabel(value) ?? '–';

const pagination = { pageSize: HISTORY_PAGE_SIZE, hideOnSinglePage: true, showSizeChanger: false };

const TRANSACTION_STATUS_TONE: Record<AccountTransaction['status'], StatusTone> = {
    onHold: 'info',
    captured: 'success',
    released: 'neutral',
    completed: 'success',
};

const transactionColumns = (
    onWaiveFee?: (row: AccountTransaction) => void,
    waived = new Set<string>()
) => [
    { title: 'Date', dataIndex: 'createdAt', key: 'createdAt', render: formatShortDate },
    {
        title: 'Type',
        dataIndex: 'type',
        key: 'type',
        render: (type: string) => TRANSACTION_TYPE_LABELS[type] ?? type,
    },
    {
        title: 'Details',
        dataIndex: 'description',
        key: 'description',
        render: (value: string | null, row: AccountTransaction) => (
            <Text className="text-sm">{value || row.referenceId}</Text>
        ),
    },
    {
        title: 'Service',
        dataIndex: 'service',
        key: 'service',
        render: (value: string | null) => value || '–',
    },
    {
        title: 'Amount',
        dataIndex: 'amount',
        key: 'amount',
        align: 'right' as const,
        render: (value: string | number, row: AccountTransaction) =>
            CREDIT_TRANSACTION_TYPES.includes(row.type) ? formatCredit(value) : formatMoney(value),
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        render: (status: AccountTransaction['status']) => (
            <StatusTag
                tone={TRANSACTION_STATUS_TONE[status] ?? 'success'}
                label={TRANSACTION_STATUS_LABELS[status] ?? status}
            />
        ),
    },
    { title: 'Bill', dataIndex: 'billMonth', key: 'billMonth', render: month },
    {
        title: '',
        dataIndex: 'id',
        key: 'actions',
        render: (transactionId: string, row: AccountTransaction) => {
            if (!isWaivableFee(row)) return null;
            if (waived.has(transactionId))
                return <Text className="text-xs text-muted">Waived</Text>;
            return onWaiveFee ? (
                <Button size="small" type="link" className="px-0" onClick={() => onWaiveFee(row)}>
                    Waive
                </Button>
            ) : null;
        },
    },
];

const billColumns = [
    { title: 'Bill', dataIndex: 'billMonth', key: 'billMonth', render: month },
    {
        title: 'Period',
        key: 'period',
        render: (_: unknown, bill: AccountBill) => billPeriodLabel(bill),
    },
    {
        title: 'Total',
        dataIndex: 'totalAmount',
        key: 'totalAmount',
        align: 'right' as const,
        render: formatMoney,
    },
    {
        title: 'Paid',
        dataIndex: 'paidAmount',
        key: 'paidAmount',
        align: 'right' as const,
        render: formatMoney,
    },
    {
        title: 'Due',
        dataIndex: 'amountDue',
        key: 'amountDue',
        align: 'right' as const,
        render: formatMoney,
    },
    { title: 'Due date', dataIndex: 'dueDate', key: 'dueDate', render: formatShortDate },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        render: (_: unknown, row: AccountBill) => {
            const meta = billStatusMeta(row);
            return (
                <StatusTag
                    tone={meta.tone}
                    label={`${meta.label}${row.daysLate ? ` (${row.daysLate} days late)` : ''}`}
                />
            );
        },
    },
    { title: 'Transactions', dataIndex: 'transactionCount', key: 'transactionCount' },
];

const paymentColumns = [
    { title: 'Date', dataIndex: 'createdAt', key: 'createdAt', render: formatShortDateTime },
    // Autopay is not offered for now; every payment here is a bank transfer.
    // {
    //     title: 'Method',
    //     dataIndex: 'method',
    //     key: 'method',
    //     render: (value: AccountPayment['method']) => PAYMENT_METHOD_LABELS[value],
    // },
    {
        title: 'Reference',
        dataIndex: 'reference',
        key: 'reference',
        render: (value: string | null) => value || '–',
    },
    { title: 'Bill', dataIndex: 'billMonth', key: 'billMonth', render: month },
    {
        title: 'Amount',
        dataIndex: 'amount',
        key: 'amount',
        align: 'right' as const,
        render: (value: string | number) => formatCredit(value),
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        render: (_: unknown, row: AccountPayment) => {
            const meta = paymentStatusMeta(row);
            return <StatusTag tone={meta.tone} label={meta.label} />;
        },
    },
];

const capNote = (rows: unknown[]) =>
    rows.length >= SERVER_HISTORY_CAP ? (
        <Text className="text-xs text-muted">Showing the latest {SERVER_HISTORY_CAP}</Text>
    ) : null;

type AccountHistoryTabsProps = {
    detail: PostpaidAccountDetail;
    onWaiveFee?: (row: AccountTransaction) => void;
};

const AccountHistoryTabs = ({ detail, onWaiveFee }: AccountHistoryTabsProps) => (
    <ReviewCard title="History">
        <Tabs
            defaultActiveKey="transactions"
            items={[
                {
                    key: 'transactions',
                    label: `Transactions (${detail.transactions.length})`,
                    children: (
                        <Flex vertical gap={8}>
                            <Table
                                size="small"
                                rowKey="id"
                                pagination={pagination}
                                columns={transactionColumns(
                                    onWaiveFee,
                                    waivedFeeIds(detail.transactions)
                                )}
                                dataSource={detail.transactions}
                                locale={{ emptyText: 'No transactions yet.' }}
                            />
                            {capNote(detail.transactions)}
                        </Flex>
                    ),
                },
                {
                    key: 'bills',
                    label: `Bills (${detail.bills.length})`,
                    children: (
                        <Table
                            size="small"
                            rowKey="id"
                            pagination={pagination}
                            columns={billColumns}
                            dataSource={detail.bills}
                            locale={{ emptyText: 'No bills yet.' }}
                        />
                    ),
                },
                {
                    key: 'payments',
                    label: `Payments (${detail.payments.length})`,
                    children: (
                        <Flex vertical gap={8}>
                            <Table
                                size="small"
                                rowKey="id"
                                pagination={pagination}
                                columns={paymentColumns}
                                dataSource={detail.payments}
                                locale={{ emptyText: 'No payments yet.' }}
                            />
                            {capNote(detail.payments)}
                        </Flex>
                    ),
                },
            ]}
        />
    </ReviewCard>
);

export default AccountHistoryTabs;
