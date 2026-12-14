import { Table, Typography } from 'antd';

import { SectionCard } from '@components/molecular/postpaidUi';

import { CreditTransaction } from '../../types';
import { formatDate, formatMoney } from '../../utils/applicationMeta';
import { TRANSACTION_TYPE_LABELS, serviceLabelOf, signedMoney } from '../../utils/walletMeta';

type BillTransactionsProps = {
    transactions: CreditTransaction[];
    total: string | number;
    title?: string;
};

const columns = [
    {
        title: 'Date',
        dataIndex: 'createdAt',
        key: 'createdAt',
        render: (value: string) => formatDate(value),
    },
    {
        title: 'Service',
        dataIndex: 'service',
        key: 'service',
        render: (value: string | null) => serviceLabelOf(value),
    },
    {
        title: 'Details',
        dataIndex: 'description',
        key: 'description',
        render: (value: string | null, row: CreditTransaction) => (
            <Typography.Text className="text-sm text-inkMuted">
                {value || TRANSACTION_TYPE_LABELS[row.type]}
            </Typography.Text>
        ),
    },
    {
        title: 'Amount',
        dataIndex: 'amount',
        key: 'amount',
        align: 'right' as const,
        render: (_: unknown, row: CreditTransaction) => signedMoney(row),
    },
];

const BillTransactions = ({
    transactions,
    total,
    title = 'Transactions in this bill',
}: BillTransactionsProps) => (
    <SectionCard title={title}>
        <Table
            rowKey="id"
            pagination={false}
            columns={columns}
            dataSource={transactions}
            scroll={{ x: 640 }}
            className="overflow-hidden rounded-t-xl"
            locale={{ emptyText: 'No transactions in this bill.' }}
            summary={() => (
                <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={3}>
                        <Typography.Text className="font-semibold text-ink">Total</Typography.Text>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="right">
                        <Typography.Text className="font-semibold text-ink">
                            {formatMoney(total)}
                        </Typography.Text>
                    </Table.Summary.Cell>
                </Table.Summary.Row>
            )}
        />
    </SectionCard>
);

export default BillTransactions;
