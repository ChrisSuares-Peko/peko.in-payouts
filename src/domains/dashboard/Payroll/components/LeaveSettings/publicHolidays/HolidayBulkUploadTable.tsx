import { useEffect, useState } from 'react';

import { Button, Col, Pagination, Row, Table, Tooltip, Typography } from 'antd';
import type { TableColumnsType } from 'antd';

import { longDate } from './holidayText';
import { HolidayBulkRow } from '../../../api/publicHolidays';

const TooltipList = ({ items }: { items: string[] }) => (
    <ul className="m-0 pl-4">
        {items.map(item => (
            <li key={item}>{item}</li>
        ))}
    </ul>
);

const dateCell = (value: string) => (value ? longDate(value) : '-');

type HolidayBulkUploadTableProps = {
    rows: HolidayBulkRow[];
    onEdit: (row: HolidayBulkRow) => void;
};

// Preview Bulk Upload table for public holidays — the same layout as the attendance preview
// (components/timesheet/bulkUpload/AttendanceBulkUploadTable).
const HolidayBulkUploadTable = ({ rows, onEdit }: HolidayBulkUploadTableProps) => {
    const [current, setCurrent] = useState(1);
    const pageSize = 10;

    // Re-checking can reorder the list (errors first) — stay on a page that exists.
    useEffect(() => {
        const lastPage = Math.max(1, Math.ceil(rows.length / pageSize));
        if (current > lastPage) setCurrent(lastPage);
    }, [rows.length, current]);

    const tableRows = rows.slice((current - 1) * pageSize, current * pageSize);

    const columns: TableColumnsType<HolidayBulkRow> = [
        {
            title: '#',
            key: 'serial',
            render: (_value, _record, index) => (current - 1) * pageSize + index + 1,
        },
        { title: 'Excel Row', dataIndex: 'rowNumber' },
        { title: 'Holiday', dataIndex: 'name', render: (name: string) => name || '-' },
        { title: 'From', dataIndex: 'from', render: dateCell },
        { title: 'To', dataIndex: 'to', render: (to: string, row) => dateCell(to || row.from) },
        { title: 'Days', dataIndex: 'days', render: (days: number | null) => days ?? '-' },
        { title: 'Reminder Date', dataIndex: 'reminder', render: dateCell },
        {
            title: 'Note',
            key: 'note',
            render: (_value, row) =>
                row.status === 'ALREADY_ADDED' ? (
                    <Tooltip title="Every date is already a holiday, so this row is skipped.">
                        <Typography.Text type="warning" className="cursor-pointer">
                            Already added
                        </Typography.Text>
                    </Tooltip>
                ) : (
                    '-'
                ),
        },
        {
            title: 'Result',
            key: 'result',
            render: (_value, row) =>
                row.status === 'PROBLEM' ? (
                    <Tooltip title={<TooltipList items={row.problems} />}>
                        <Typography.Text type="danger" className="cursor-pointer">
                            {`Error (${row.problems.length})`}
                        </Typography.Text>
                    </Tooltip>
                ) : (
                    <Typography.Text type="success">Success</Typography.Text>
                ),
        },
        {
            title: 'Actions',
            key: 'actions',
            width: '10%',
            render: (_value, row) => (
                <Button type="link" danger onClick={() => onEdit(row)}>
                    View and Edit
                </Button>
            ),
        },
    ];

    return (
        <Row className="mt-4" gutter={[0, 20]}>
            <Col span={24}>
                <Table
                    rowKey={record => record.rowNumber}
                    columns={columns}
                    dataSource={tableRows}
                    scroll={{ x: 1100 }}
                    pagination={false}
                />
            </Col>
            <Col span={24}>
                <div className="flex xs:justify-center md:justify-end xs:mt-4">
                    <Pagination
                        current={current}
                        pageSize={pageSize}
                        total={rows.length}
                        showSizeChanger={false}
                        onChange={page => setCurrent(page)}
                    />
                </div>
            </Col>
        </Row>
    );
};

export default HolidayBulkUploadTable;
