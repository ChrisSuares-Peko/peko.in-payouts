import { useCallback, useEffect, useMemo, useState } from 'react';

import { Button, Flex, Spin, Switch, Table, Tag, Typography } from 'antd';
import { Content } from 'antd/es/layout/layout';
import { useNavigate, useParams } from 'react-router-dom';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import {
    addBonusIncentivePayments,
    BonusIncentiveUpload,
    BonusIncentiveUploadRow,
    getBonusIncentiveUpload,
} from '../api/bonusIncentiveUpload';
import BonusIncentiveBulkUploadModal from '../components/modals/BonusIncentiveBulkUploadModal';
import { monthLabel, PAYMENT_TYPE_LABELS } from '../utils/bonusIncentive';

const SALARY_DETAILS_PATH = `/${paths.payroll.index}/${paths.payroll.employeesSalary}`;
const previewPath = (uploadId: string) =>
    `${SALARY_DETAILS_PATH}/${paths.payroll.bonusIncentiveUpload}/${uploadId}`;

// Preview Bulk Upload for Bonus & Incentives (Salary Details › Bonus & Incentives › Bulk
// upload). The upload is kept by the payroll service, so a refresh reloads it by id. Rows with
// errors are never added: HR corrects the file and uploads it again (no editing here).
function BonusIncentiveBulkUpload() {
    const { uploadId = '' } = useParams();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);

    const [upload, setUpload] = useState<BonusIncentiveUpload | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [onlyErrors, setOnlyErrors] = useState(false);
    const [openUploadModal, setOpenUploadModal] = useState(false);
    const [openConfirm, setOpenConfirm] = useState(false);
    const [isAdding, setIsAdding] = useState(false);

    const backToSalaryDetails = useCallback(
        (target: BonusIncentiveUpload | null) =>
            navigate(SALARY_DETAILS_PATH, {
                replace: true,
                state: target ? { month: target.month, year: target.year } : undefined,
            }),
        [navigate]
    );

    useEffect(() => {
        let cancelled = false;
        setIsLoading(true);
        getBonusIncentiveUpload({ userId: id, userType: role, uploadId }).then(data => {
            if (cancelled) return;
            setIsLoading(false);
            if (data) setUpload(data);
            else backToSalaryDetails(null);
        });
        return () => {
            cancelled = true;
        };
    }, [id, role, uploadId, backToSalaryDetails]);

    const isAdded = upload?.status === 'ADDED';
    const rows = useMemo(() => upload?.rows ?? [], [upload]);
    const readyCount = rows.filter(r => r.status === 'READY').length;
    const errorCount = rows.length - readyCount;
    const month = upload ? monthLabel(upload.month, upload.year) : '';

    // After Add Payments only the rows left out are listed, with their reasons.
    const shownRows = useMemo(() => {
        if (isAdded) return rows.filter(r => !r.added);
        return onlyErrors ? rows.filter(r => r.status === 'ERROR') : rows;
    }, [rows, isAdded, onlyErrors]);

    const handleAdd = async () => {
        if (!upload) return;
        setIsAdding(true);
        const { upload: saved, ok } = await addBonusIncentivePayments({ userId: id, userType: role, uploadId });
        setIsAdding(false);
        setOpenConfirm(false);
        if (saved) setUpload(saved);
        if (ok && saved && saved.result.leftOutCount === 0) {
            dispatch(showToast({ variant: 'success', description: 'Bonuses and incentives added' }));
            backToSalaryDetails(saved);
        }
    };

    // Laid out as in the prototype: Row, Employee (name over ID), Type, Name, Amount, Status.
    const columns = [
        { title: 'Row', dataIndex: 'rowNumber', key: 'rowNumber', width: 64 },
        {
            title: 'Employee',
            key: 'employee',
            width: 220,
            render: (_: unknown, row: BonusIncentiveUploadRow) => (
                <Flex vertical>
                    <Typography.Text strong>{row.employeeName || '—'}</Typography.Text>
                    <Typography.Text type="secondary" className="text-xs">
                        {row.employeeCode || '—'}
                    </Typography.Text>
                </Flex>
            ),
        },
        {
            title: 'Type',
            key: 'type',
            width: 180,
            render: (_: unknown, row: BonusIncentiveUploadRow) =>
                (row.type && PAYMENT_TYPE_LABELS[row.type]) || row.typeText || '—',
        },
        {
            title: 'Name',
            key: 'name',
            width: 200,
            render: (_: unknown, row: BonusIncentiveUploadRow) => row.name || '—',
        },
        {
            title: 'Amount',
            key: 'amount',
            width: 140,
            align: 'right' as const,
            render: (_: unknown, row: BonusIncentiveUploadRow) => {
                if (row.amount !== null) return `₹ ${formatNumberWithLocalString(row.amount)}`;
                return row.amountText || '—';
            },
        },
        {
            title: 'Status',
            key: 'status',
            render: (_: unknown, row: BonusIncentiveUploadRow) =>
                row.status === 'READY' ? (
                    <Flex gap={6} wrap="wrap" align="center">
                        <Tag color="green" className="m-0">
                            Ready
                        </Tag>
                        {row.notes.map(note => (
                            <Tag key={note} color="orange" className="m-0">
                                {note}
                            </Tag>
                        ))}
                    </Flex>
                ) : (
                    <Flex vertical gap={2} align="start">
                        <Tag color="red" className="m-0">
                            Error
                        </Tag>
                        {row.reasons.map(reason => (
                            <Typography.Text key={reason} type="danger" className="text-xs">
                                {reason}
                            </Typography.Text>
                        ))}
                    </Flex>
                ),
        },
    ];

    if (isLoading || !upload) {
        return (
            <Flex justify="center" className="mt-20">
                <Spin />
            </Flex>
        );
    }

    return (
        <Content className="pb-20">
            <Flex justify="space-between" align="flex-start" wrap="wrap" gap={12} className="mb-5">
                <div className="min-w-0 flex-1 basis-[20rem]">
                    <Typography.Text className="text-xl font-medium block mb-1">Preview Bulk Upload</Typography.Text>
                    <Typography.Text type="secondary" className="block max-w-2xl">
                        One-time payments for the selected month. They do not change the employee&apos;s CTC or
                        salary structure.
                    </Typography.Text>
                </div>
                <Flex gap={10} wrap="wrap" className="shrink-0">
                    <Button danger onClick={() => setOpenUploadModal(true)} disabled={isAdding}>
                        Reupload
                    </Button>
                    {isAdded ? (
                        <Button type="primary" danger onClick={() => backToSalaryDetails(upload)}>
                            Back to Salary Details
                        </Button>
                    ) : (
                        <Button
                            type="primary"
                            danger
                            onClick={() => setOpenConfirm(true)}
                            disabled={readyCount === 0 || upload.status !== 'PREVIEW'}
                        >
                            Add Payments
                        </Button>
                    )}
                </Flex>
            </Flex>

            <Flex vertical gap={16}>
                {isAdded ? (
                    <Flex vertical gap={4}>
                        <Flex gap={8} wrap="wrap" align="center">
                            <Typography.Text strong>{month}</Typography.Text>
                            <Tag color="green">{upload.result.addedCount} added</Tag>
                            <Tag color={upload.result.leftOutCount > 0 ? 'red' : 'default'}>
                                {upload.result.leftOutCount} left out
                            </Tag>
                        </Flex>
                        {upload.result.leftOutCount > 0 && (
                            <Typography.Text type="secondary" className="text-sm">
                                The rows below were not added. Correct them in the file and upload it again.
                            </Typography.Text>
                        )}
                    </Flex>
                ) : (
                    <Flex gap={8} wrap="wrap" align="center">
                        <Typography.Text strong>{month}</Typography.Text>
                        <Tag color="green">{readyCount} ready</Tag>
                        <Tag color={errorCount > 0 ? 'red' : 'default'}>{errorCount} with errors</Tag>
                        <span className="flex-1" />
                        {errorCount > 0 && (
                            <Flex gap={8} align="center">
                                <Switch size="small" checked={onlyErrors} onChange={setOnlyErrors} />
                                <Typography.Text>Only rows with errors</Typography.Text>
                            </Flex>
                        )}
                    </Flex>
                )}
                <Table
                    size="small"
                    rowKey="rowNumber"
                    columns={columns}
                    dataSource={shownRows}
                    pagination={{ pageSize: 20, showSizeChanger: false, hideOnSinglePage: true }}
                    scroll={{ x: 900 }}
                />
            </Flex>

            {openUploadModal && (
                <BonusIncentiveBulkUploadModal
                    open={openUploadModal}
                    handleCancel={() => setOpenUploadModal(false)}
                    month={upload.month}
                    year={upload.year}
                    onUploaded={uploaded => {
                        setOpenUploadModal(false);
                        setOnlyErrors(false);
                        setUpload(uploaded);
                        navigate(previewPath(uploaded.id), { replace: true });
                    }}
                />
            )}

            <ConfirmationModal
                isOpen={openConfirm}
                handleCancel={() => setOpenConfirm(false)}
                title={`Add these payments to ${month} salary?`}
                handleSubmit={handleAdd}
                isLoading={isAdding}
            />
        </Content>
    );
}

export default BonusIncentiveBulkUpload;
