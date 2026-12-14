import { Empty, Pagination, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/lib/table';

import { HISTORY_PAGE_SIZE } from '../../hooks/useExportHistory';
import { HistoryRow, HistoryStatus } from '../../types';
import { dateOnly, dateTime } from '../../utils/format';
import { CARD_CLASS } from '../../utils/ui';
import StatusPill, { PillTone } from '../common/StatusPill';

const { Text, Title } = Typography;

const STATUS_META: Record<HistoryStatus, { label: string; tone: PillTone }> = {
    COMPLETED: { label: 'Completed', tone: 'success' },
    PARTIAL: { label: 'Partly failed', tone: 'warning' },
    FAILED: { label: 'Failed', tone: 'danger' },
    IN_PROGRESS: { label: 'In progress', tone: 'info' },
};

const columns: ColumnsType<HistoryRow> = [
    {
        key: 'exportedOn',
        title: 'Exported on',
        dataIndex: 'exportedOn',
        render: value => dateTime(value),
    },
    {
        key: 'range',
        title: 'Date range',
        render: (_, row) => `${dateOnly(row.dateRange.from)} – ${dateOnly(row.dateRange.to)}`,
    },
    { key: 'software', title: 'Software', dataIndex: 'providerName' },
    { key: 'entries', title: 'Entries', dataIndex: 'entries', align: 'right' },
    {
        key: 'status',
        title: 'Status',
        dataIndex: 'status',
        render: (status: HistoryStatus) => (
            <StatusPill label={STATUS_META[status].label} tone={STATUS_META[status].tone} />
        ),
    },
    {
        key: 'details',
        title: 'Details',
        render: (_, row) => (
            <Text className="text-textBody">
                {row.exported} exported
                {row.failed ? ` · ${row.failed} failed` : ''}
                {row.pending ? ` · ${row.pending} queued` : ''}
            </Text>
        ),
    },
];

interface ExportHistoryTableProps {
    rows: HistoryRow[];
    count: number;
    page: number;
    isLoading: boolean;
    onPageChange: (page: number) => void;
    emptyText?: string;
}

const ExportHistoryTable = ({
    rows,
    count,
    page,
    isLoading,
    onPageChange,
    emptyText,
}: ExportHistoryTableProps) => (
    <section className="flex flex-col gap-4">
        <Title level={5} className="!mb-0 !text-base !font-semibold !text-textHeadings">
            Export history
        </Title>
        <div className={`overflow-hidden ${CARD_CLASS}`}>
            <Table<HistoryRow>
                columns={columns}
                dataSource={rows}
                rowKey="batchId"
                loading={isLoading}
                pagination={false}
                scroll={{ x: 760 }}
                locale={{
                    emptyText: (
                        <Empty
                            description={
                                emptyText ??
                                'No exports yet — connect a software above to get started.'
                            }
                        />
                    ),
                }}
            />
            {count > HISTORY_PAGE_SIZE && (
                <Pagination
                    current={page}
                    total={count}
                    pageSize={HISTORY_PAGE_SIZE}
                    showSizeChanger={false}
                    onChange={onPageChange}
                    className="px-6 py-4 text-end"
                />
            )}
        </div>
    </section>
);

export default ExportHistoryTable;
