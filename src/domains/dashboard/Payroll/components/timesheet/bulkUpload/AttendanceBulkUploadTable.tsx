import { useEffect, useState } from 'react';

import { Button, Col, Pagination, Row, Table, Tooltip, Typography } from 'antd';
import type { TableColumnsType } from 'antd';

import { AttendanceBulkRow } from '../../../api/dashBoardIndex';

export const ATTENDANCE_STATUS_LABELS: Record<string, string> = {
    present: 'Present',
    late: 'Late',
    'half-day': 'Half Day',
    absent: 'Absent',
    'on-leave': 'On Leave',
};

// "HH:mm" (IST, as sent to the server) → "09:30 AM"; anything that isn't a valid time is
// shown exactly as typed so the error next to it makes sense.
export const formatTime = (time: string) => {
    if (!time) return '-';
    const match = /^(\d{2}):(\d{2})$/.exec(time);
    if (!match) return time;
    const hours = Number(match[1]);
    const suffix = hours >= 12 ? 'PM' : 'AM';
    return `${String(hours % 12 || 12).padStart(2, '0')}:${match[2]} ${suffix}`;
};

const TooltipList = ({ items }: { items: string[] }) => (
    <ul className="m-0 pl-4">
        {items.map(item => (
            <li key={item}>{item}</li>
        ))}
    </ul>
);

type TableRow = AttendanceBulkRow & { index: number };

type AttendanceBulkUploadTableProps = {
    rows: AttendanceBulkRow[];
    onEdit: (index: number) => void;
};

const AttendanceBulkUploadTable = ({ rows, onEdit }: AttendanceBulkUploadTableProps) => {
    const [current, setCurrent] = useState(1);
    const pageSize = 10;

    // Re-validation can shrink/reorder the list (errors first) — stay on a page that exists.
    useEffect(() => {
        const lastPage = Math.max(1, Math.ceil(rows.length / pageSize));
        if (current > lastPage) setCurrent(lastPage);
    }, [rows.length, current]);

    // A row's position in `rows` is its key — Employee ID + date is exactly what's being
    // validated, so it can be blank or duplicated.
    const tableRows: TableRow[] = rows
        .map((row, index) => ({ ...row, index }))
        .slice((current - 1) * pageSize, current * pageSize);

    const columns: TableColumnsType<TableRow> = [
        {
            title: '#',
            key: 'serial',
            render: (_value, _record, index) => (current - 1) * pageSize + index + 1,
        },
        { title: 'Excel Row', dataIndex: 'rowNumber' },
        { title: 'Employee ID', dataIndex: 'employeeId', render: (value: string) => value || '-' },
        {
            title: 'Name',
            dataIndex: 'employeeName',
            render: (value?: string | null) => value || '-',
        },
        { title: 'Date', dataIndex: 'date', render: (value: string) => value || '-' },
        {
            title: 'Status',
            dataIndex: 'status',
            render: (value: string) => ATTENDANCE_STATUS_LABELS[value] ?? (value || '-'),
        },
        { title: 'Check-In', dataIndex: 'checkIn', render: formatTime },
        { title: 'Check-Out', dataIndex: 'checkOut', render: formatTime },
        { title: 'Leave Type', dataIndex: 'leaveType', render: (value: string) => value || '-' },
        {
            title: 'Note',
            dataIndex: 'warnings',
            render: (warnings: string[]) =>
                warnings.length > 0 ? (
                    <Tooltip title={<TooltipList items={warnings} />}>
                        <Typography.Text type="warning" className="cursor-pointer">
                            {warnings.length === 1 ? warnings[0] : `${warnings.length} notes`}
                        </Typography.Text>
                    </Tooltip>
                ) : (
                    '-'
                ),
        },
        {
            title: 'Result',
            dataIndex: 'errors',
            render: (errors: string[]) =>
                errors.length === 0 ? (
                    <Typography.Text type="success">Success</Typography.Text>
                ) : (
                    <Tooltip title={<TooltipList items={errors} />}>
                        <Typography.Text type="danger" className="cursor-pointer">
                            {`Error (${errors.length})`}
                        </Typography.Text>
                    </Tooltip>
                ),
        },
        {
            title: 'Actions',
            dataIndex: 'index',
            width: '10%',
            render: (index: number) => (
                <Button type="link" danger onClick={() => onEdit(index)}>
                    View and Edit
                </Button>
            ),
        },
    ];

    return (
        <Row className="mt-4" gutter={[0, 20]}>
            <Col span={24}>
                <Table
                    rowKey={record => record.index}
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

export default AttendanceBulkUploadTable;
