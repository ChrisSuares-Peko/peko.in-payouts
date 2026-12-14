import { ReactNode } from 'react';

import { Table } from 'antd';

export type KeyValueRow = { key: string; label: ReactNode; value: ReactNode };

type KeyValueTableProps = {
    rows: KeyValueRow[];
    className?: string;
};

const columns = [
    {
        dataIndex: 'label',
        key: 'label',
        width: '42%',
        onCell: () => ({ className: '!bg-impactReportCardBg !text-inkMuted' }),
    },
    {
        dataIndex: 'value',
        key: 'value',
        onCell: () => ({ className: '!text-ink' }),
    },
];

const KeyValueTable = ({ rows, className = '' }: KeyValueTableProps) => (
    <Table<KeyValueRow>
        size="middle"
        showHeader={false}
        pagination={false}
        rowKey="key"
        columns={columns}
        dataSource={rows}
        className={`overflow-hidden rounded-xl border border-lineLight ${className}`}
    />
);

export default KeyValueTable;
