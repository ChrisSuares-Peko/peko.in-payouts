import { useState } from 'react';

import { Button, Col, Flex, Pagination, Row, Table, Tooltip, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { Content } from 'antd/es/layout/layout';
import dayjs from 'dayjs';
import { saveAs } from 'file-saver';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import {
    OpeningRow,
    getOpeningTemplate,
    importOpeningRows,
    reviewOpeningFile,
} from '../api/leaveApis/hrLeaveBalances';
import PayrollBulkUploadModal from '../components/modals/PayrollBulkUploadModal';

// Preview Bulk Upload for leave opening balances (Payroll → Leave → Balances › Import opening
// balances) — the same layout as the employee, attendance and public holiday previews. Rows
// arrive through router state from the upload; only Ready rows are imported.

const BALANCES_PATH = `/${paths.payroll.index}/${paths.payroll.employeeLeave}?tab=balances`;
const PAGE_SIZE = 10;

const sortRows = (rows: OpeningRow[]) =>
    [...rows].sort(
        (a, b) =>
            (a.status === 'PROBLEM' ? 0 : 1) - (b.status === 'PROBLEM' ? 0 : 1) ||
            a.rowNumber - b.rowNumber
    );
const dateText = (value: string | null | undefined) =>
    value ? dayjs(value).format('D MMM YYYY') : '-';

function OpeningBalanceBulkUpload() {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const scope = { userType: role, userId: id };
    const [rows, setRows] = useState<OpeningRow[]>(
        sortRows((location.state as { rows?: OpeningRow[] } | null)?.rows ?? [])
    );
    const [current, setCurrent] = useState(1);
    const [uploadOpen, setUploadOpen] = useState(false);
    const [checking, setChecking] = useState(false);
    const [templateLoading, setTemplateLoading] = useState(false);
    const [importing, setImporting] = useState(false);

    // Opened directly (bookmark, refresh) with nothing uploaded — back to Balances.
    if (rows.length === 0) return <Navigate to={BALANCES_PATH} replace />;

    const errorCount = rows.filter(row => row.status === 'PROBLEM').length;
    const readyCount = rows.length - errorCount;
    const replaceCount = rows.filter(row => row.status === 'READY' && row.replaces !== null).length;

    const reupload = async (file: File) => {
        setChecking(true);
        try {
            setRows(sortRows(await reviewOpeningFile(scope, file)));
            setCurrent(1);
            setUploadOpen(false);
            dispatch(showToast({ variant: 'success', description: 'Please review the records' }));
        } catch (error: any) {
            dispatch(
                showToast({
                    variant: 'error',
                    description: error?.response?.data?.message || 'This file can’t be read.',
                })
            );
        } finally {
            setChecking(false);
        }
    };

    const downloadTemplate = async () => {
        setTemplateLoading(true);
        try {
            saveAs(await getOpeningTemplate(scope), 'OpeningBalancesTemplate.xlsx');
        } finally {
            setTemplateLoading(false);
        }
    };

    const submit = async () => {
        setImporting(true);
        try {
            const message = await importOpeningRows(
                scope,
                rows.filter(row => row.status === 'READY')
            );
            dispatch(showToast({ variant: 'success', description: message }));
            // replace: Back must not return to an already-saved preview.
            navigate(BALANCES_PATH, { replace: true });
        } catch (error: any) {
            dispatch(
                showToast({
                    variant: 'error',
                    description:
                        error?.response?.data?.message || 'The balances couldn’t be imported.',
                })
            );
        } finally {
            setImporting(false);
        }
    };

    const columns: TableColumnsType<OpeningRow> = [
        {
            title: '#',
            key: 'serial',
            render: (_value, _record, index) => (current - 1) * PAGE_SIZE + index + 1,
        },
        { title: 'Excel Row', dataIndex: 'rowNumber' },
        { title: 'Employee ID', dataIndex: 'employeeId', render: (value: string) => value || '-' },
        {
            title: 'Employee',
            dataIndex: 'employeeName',
            render: (value: string | null) => value || '-',
        },
        {
            title: 'Leave type',
            key: 'leaveType',
            render: (_value, row) => row.typeName || row.leaveType || '-',
        },
        {
            title: 'Opening balance',
            key: 'opening',
            render: (_value, row) => (row.days ?? row.opening) || '-',
        },
        {
            title: 'As of',
            dataIndex: 'asOf',
            render: (value: string) => (value ? dateText(value) : 'Today'),
        },
        {
            title: 'Leave year',
            dataIndex: 'leaveYear',
            render: (year: OpeningRow['leaveYear']) =>
                year ? `${dateText(year.start)} – ${dateText(year.end)}` : '-',
        },
        {
            title: 'Note',
            key: 'note',
            render: (_value, row) => {
                if (row.status !== 'READY') return '-';
                if (row.replaces !== null) {
                    return (
                        <Typography.Text type="warning">
                            Replaces the current opening balance of {row.replaces}
                        </Typography.Text>
                    );
                }
                return (
                    <Tooltip title="This leave year has no opening balance yet. After the import, the imported number is the year’s balance and its automatic credits stop.">
                        <Typography.Text type="secondary" className="cursor-pointer">
                            New opening balance
                        </Typography.Text>
                    </Tooltip>
                );
            },
        },
        {
            title: 'Result',
            key: 'result',
            render: (_value, row) =>
                row.status === 'PROBLEM' ? (
                    <Tooltip
                        title={
                            <ul className="m-0 pl-4">
                                {row.problems.map(problem => (
                                    <li key={problem}>{problem}</li>
                                ))}
                            </ul>
                        }
                    >
                        <Typography.Text
                            type="danger"
                            className="cursor-pointer"
                        >{`Error (${row.problems.length})`}</Typography.Text>
                    </Tooltip>
                ) : (
                    <Typography.Text type="success">Ready</Typography.Text>
                ),
        },
    ];

    return (
        <Content>
            <Row className="mt-3">
                <Col span={24}>
                    <Flex className="flex-col md:justify-between md:flex-row">
                        <Typography.Paragraph className="text-xl font-medium">
                            Preview Bulk Upload
                        </Typography.Paragraph>
                        <Flex gap={10} className="justify-end">
                            <Button danger onClick={() => setUploadOpen(true)} disabled={importing}>
                                Reupload
                            </Button>
                            <Button
                                type="primary"
                                danger
                                onClick={submit}
                                loading={importing}
                                disabled={readyCount === 0}
                            >
                                {`Import ${readyCount} row${readyCount === 1 ? '' : 's'}`}
                            </Button>
                        </Flex>
                    </Flex>
                    <Typography.Paragraph type="secondary" className="mt-3">
                        Total Records: <span className="font-semibold">{rows.length}</span>
                    </Typography.Paragraph>
                    <Typography.Paragraph type="danger" className="text-sm mt-1">
                        ({errorCount} out of {rows.length} records have errors)
                    </Typography.Paragraph>
                    <Typography.Paragraph type="secondary" className="text-xs mt-1">
                        Only Ready rows are imported.
                        {replaceCount > 0
                            ? ` ${replaceCount} of them replace an existing opening balance.`
                            : ''}
                    </Typography.Paragraph>
                </Col>
                <Col span={24} className="mt-4">
                    <Table
                        rowKey={record => record.rowNumber}
                        columns={columns}
                        dataSource={rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)}
                        scroll={{ x: 1100 }}
                        pagination={false}
                    />
                </Col>
                <Col span={24}>
                    <div className="flex xs:justify-center md:justify-end mt-5">
                        <Pagination
                            current={current}
                            pageSize={PAGE_SIZE}
                            total={rows.length}
                            showSizeChanger={false}
                            onChange={setCurrent}
                        />
                    </div>
                </Col>
            </Row>
            {uploadOpen && (
                <PayrollBulkUploadModal
                    open={uploadOpen}
                    handleCancel={() => setUploadOpen(false)}
                    onUpload={reupload}
                    onDownloadTemplate={downloadTemplate}
                    isUploading={checking}
                    isTemplateLoading={templateLoading}
                />
            )}
        </Content>
    );
}

export default OpeningBalanceBulkUpload;
