import { Table } from 'antd';

import { CreditTransaction, PostpaidStatement } from '../../types';
import { formatDate } from '../../utils/applicationMeta';
import { TRANSACTION_TYPE_LABELS, serviceLabelOf, signedMoney } from '../../utils/walletMeta';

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
        title: 'Merchant or reference',
        dataIndex: 'description',
        key: 'description',
        render: (value: string | null, row: CreditTransaction) =>
            value || `${TRANSACTION_TYPE_LABELS[row.type]} ${row.referenceId}`,
    },
    {
        title: 'Amount',
        dataIndex: 'amount',
        key: 'amount',
        align: 'right' as const,
        render: (_: unknown, row: CreditTransaction) => signedMoney(row),
    },
];

const StatementTable = ({ statement }: { statement: PostpaidStatement }) => (
    <Table
        size="small"
        rowKey="id"
        pagination={false}
        columns={columns}
        dataSource={statement.transactions}
        scroll={{ x: 600 }}
        className="overflow-hidden rounded-t-xl"
        locale={{ emptyText: 'No charges in this period.' }}
    />
);

export default StatementTable;
