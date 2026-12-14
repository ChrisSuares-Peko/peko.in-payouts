import { useMemo } from 'react';

import { Flex, Pagination, Table, Typography } from 'antd';

import { buildColumns, ColumnContext, ColumnOverrides } from './columns';
import { PAGE_SIZE_OPTIONS } from '../../hooks/useExportTransactions';
import { ExportRow } from '../../types';
import { isLocked } from '../../utils/mapping';
import { CARD_CLASS } from '../../utils/ui';

const { Text } = Typography;

const DEFAULT_FOOTNOTE =
    'Only successful payments are listed. Platform fees, cashbacks and refunds appear as their own rows under the transaction they belong to.';
const DEFAULT_SCROLL_X = 2940;

interface MappingTableProps extends ColumnContext {
    overrides?: ColumnOverrides;
    footnote?: string;
    scrollX?: number;

    rows: ExportRow[];
    count: number;
    page: number;
    pageSize: number;
    isLoading: boolean;
    selectedKeys: string[];
    onSelectionChange: (keys: string[]) => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
}

const MappingTable = ({
    rows,
    count,
    page,
    pageSize,
    isLoading,
    selectedKeys,
    onSelectionChange,
    onPageChange,
    onPageSizeChange,
    overrides,
    footnote = DEFAULT_FOOTNOTE,
    scrollX = DEFAULT_SCROLL_X,
    ...context
}: MappingTableProps) => {
    const columns = useMemo(() => buildColumns(context, overrides), [context, overrides]);

    return (
        <section aria-label="Transactions to export" className={`overflow-hidden ${CARD_CLASS}`}>
            <Table<ExportRow>
                size="middle"
                rowKey="rowKey"
                columns={columns}
                dataSource={rows}
                loading={isLoading}
                pagination={false}
                scroll={{ x: scrollX }}

                rowClassName={row => (row.exportable ? '' : 'bg-gray-50')}
                rowSelection={{
                    selectedRowKeys: selectedKeys,
                    onChange: keys => onSelectionChange(keys.map(String)),
                    getCheckboxProps: row => ({ disabled: isLocked(row) }),
                }}
            />
            <Flex wrap="wrap" align="center" justify="end" gap={8} className="px-6 py-4">
                <Text className="mr-auto text-textBody">{footnote}</Text>

                <Pagination
                    current={page}
                    total={count}
                    pageSize={pageSize}
                    showSizeChanger
                    pageSizeOptions={PAGE_SIZE_OPTIONS}
                    showTotal={total => `Total ${total} rows`}
                    onShowSizeChange={(_, size) => onPageSizeChange(size)}
                    onChange={(next, size) => {
                        if (size === pageSize) onPageChange(next);
                    }}
                />
            </Flex>
        </section>
    );
};

export default MappingTable;
