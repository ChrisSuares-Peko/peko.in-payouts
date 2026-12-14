import React, { useCallback, useEffect, useState } from 'react';

import { DownloadOutlined, SearchOutlined, UploadOutlined } from '@ant-design/icons';
import { Alert, Avatar, Button, Flex, Input, Select, Tag, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';
import { saveAs } from 'file-saver';
import { useNavigate } from 'react-router-dom';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';
import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import { InfoTip } from '@src/domains/employee/components/leave/LeaveOverviewCards';
import { initials } from '@src/domains/employee/components/team/teamText';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import useDebounce from '@src/hooks/useDebounce';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import AdjustBalanceModal from './AdjustBalanceModal';
import EmployeeLeaveDrawer from './EmployeeLeaveDrawer';
import { confirmEmployeeProbation } from '../../api/employeeApi';
import {
    BalanceRow,
    BalancesPage,
    BalancesQuery,
    exportLeaveBalances,
    getLeaveBalances,
    getOpeningTemplate,
    reviewOpeningFile,
} from '../../api/leaveApis/hrLeaveBalances';
import PayrollBulkUploadModal from '../modals/PayrollBulkUploadModal';

const { Text } = Typography;

// Payroll → Leave → Balances, as in the prototype: every employee's position this leave year —
// "available / allocated" per yearly type with what's in request, the days late check-ins and
// absent days took from leave ("Late / absent", user decision 2026-12-01), loss of pay — with
// Mark active (probation), Adjust balance, Import opening balances, Export, and a click on a
// row for that employee's cards and log.

export const OPENING_PREVIEW_PATH = `/${paths.payroll.index}/${paths.payroll.employeeLeave}/opening-balances/${paths.payroll.bulkUpload}`;

type Props = {
    reloadKey: number;
    onChanged: () => void;
};

const FIRST: BalancesQuery = { search: '', department: null, status: null, page: 1 };
const fmt = (value: number) => String(Math.round(value * 100) / 100);

const HrBalancesTab = ({ reloadKey, onChanged }: Props) => {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const scope = { userType: role, userId: id };
    const [query, setQuery] = useState<BalancesQuery>(FIRST);
    const [searchText, setSearchText] = useState('');
    const search = useDebounce(searchText, 400);
    const [data, setData] = useState<BalancesPage | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [openEmployee, setOpenEmployee] = useState<string | null>(null);
    const [adjusting, setAdjusting] = useState<BalanceRow | null>(null);
    const [confirming, setConfirming] = useState<BalanceRow | null>(null);
    const [confirmBusy, setConfirmBusy] = useState(false);
    const [uploadOpen, setUploadOpen] = useState(false);
    const [checking, setChecking] = useState(false);
    const [templateLoading, setTemplateLoading] = useState(false);

    useEffect(() => {
        setQuery(current =>
            current.search === search ? current : { ...current, search, page: 1 }
        );
    }, [search]);

    const load = useCallback(async () => {
        setLoading(true);
        setFailed(false);
        try {
            setData(await getLeaveBalances({ userType: role, userId: id }, query));
        } catch {
            setFailed(true);
        } finally {
            setLoading(false);
        }
    }, [role, id, query]);

    useEffect(() => {
        load();
    }, [load, reloadKey]);

    const changed = () => {
        load();
        onChanged();
    };

    const download = async () => {
        setExporting(true);
        try {
            saveAs(
                await exportLeaveBalances(scope, query),
                `leave-balances-${dayjs().format('YYYY-MM-DD')}.xlsx`
            );
        } catch (error: any) {
            dispatch(
                showToast({
                    description: error?.response?.data?.message || 'The file couldn’t be created.',
                    variant: 'error',
                })
            );
        } finally {
            setExporting(false);
        }
    };

    const markActive = async () => {
        if (!confirming) return;
        setConfirmBusy(true);
        const result = await confirmEmployeeProbation({
            userType: role,
            userId: id,
            employeeId: confirming.employee.id,
        });
        setConfirmBusy(false);
        if (result.success) {
            dispatch(
                showToast({
                    description: `${confirming.employee.name} is now active.`,
                    variant: 'success',
                })
            );
            setConfirming(null);
            changed();
        } else {
            dispatch(
                showToast({
                    description: result.errorMessage || 'Couldn’t mark the employee active.',
                    variant: 'error',
                })
            );
        }
    };

    const downloadTemplate = async () => {
        setTemplateLoading(true);
        try {
            saveAs(await getOpeningTemplate(scope), 'OpeningBalancesTemplate.xlsx');
        } catch (error: any) {
            dispatch(
                showToast({
                    description:
                        error?.response?.data?.message || 'The template couldn’t be downloaded.',
                    variant: 'error',
                })
            );
        } finally {
            setTemplateLoading(false);
        }
    };

    const checkFile = async (file: File) => {
        setChecking(true);
        try {
            const rows = await reviewOpeningFile(scope, file);
            setUploadOpen(false);
            navigate(OPENING_PREVIEW_PATH, { state: { rows } });
        } catch (error: any) {
            dispatch(
                showToast({
                    description: error?.response?.data?.message || 'This file can’t be read.',
                    variant: 'error',
                })
            );
        } finally {
            setChecking(false);
        }
    };

    const typeColumns: GenericColumns<BalanceRow> = (data?.columns || []).map(column => ({
        title: (
            <Flex vertical>
                <span>{column.name}</span>
                <span className="text-xs font-normal text-titleText">
                    {column.kind === 'COMP_OFF' ? 'available / earned' : 'available / allocated'}
                </span>
            </Flex>
        ),
        dataIndex: 'types',
        key: column.id,
        width: 130,
        neverFold: true,
        render: (_: BalanceRow['types'], row: BalanceRow) => {
            const cell = row.types[column.id];
            if (!cell) return <Text type="secondary">—</Text>;
            return (
                <span className="whitespace-nowrap tabular-nums">
                    <b className="font-medium">{fmt(cell.available)}</b>
                    <span className="text-titleText"> / {fmt(cell.allocated)}</span>
                    {cell.inRequest > 0 && (
                        <span className="block text-xs text-titleText">
                            {fmt(cell.inRequest)} in request
                        </span>
                    )}
                </span>
            );
        },
    }));

    // Every column stays on the row (none folds into a + row): the table scrolls sideways on
    // narrow screens with Employee pinned on the left, so every leave type stays visible.
    const columns: GenericColumns<BalanceRow> = [
        {
            title: 'Employee',
            dataIndex: 'employee',
            key: 'employee',
            fixed: 'left',
            width: 220,
            neverFold: true,
            render: (_: BalanceRow['employee'], row: BalanceRow) => (
                <Flex align="center" gap={10} className="min-w-0">
                    <Avatar
                        size={32}
                        className="shrink-0 !bg-brandPrimary"
                        src={row.employee.profileImage || undefined}
                    >
                        {initials(row.employee.name)}
                    </Avatar>
                    <Flex vertical className="min-w-0">
                        <Text strong ellipsis>
                            {row.employee.name}
                        </Text>
                        <Text type="secondary" ellipsis className="text-xs">
                            {row.employee.employeeId || row.employee.email || ''}
                        </Text>
                    </Flex>
                </Flex>
            ),
        },
        {
            title: 'Department',
            dataIndex: 'employee',
            key: 'department',
            width: 140,
            neverFold: true,
            render: (_: BalanceRow['employee'], row: BalanceRow) =>
                row.employee.department || <Text type="secondary">–</Text>,
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            width: 120,
            neverFold: true,
            render: (status: BalanceRow['status'], row: BalanceRow) =>
                status === 'PROBATION' ? (
                    <Flex vertical gap={2} align="start">
                        <Tag color="warning" bordered={false} className="m-0">
                            Probation
                        </Tag>
                        <Button
                            type="link"
                            size="small"
                            className="!px-0"
                            onClick={event => {
                                event.stopPropagation();
                                setConfirming(row);
                            }}
                        >
                            Mark active
                        </Button>
                    </Flex>
                ) : (
                    <Tag color="success" bordered={false} className="m-0">
                        Active
                    </Tag>
                ),
        },
        ...typeColumns,
        {
            title: 'Late / absent',
            dataIndex: 'lateAbsent',
            key: 'lateAbsent',
            width: 110,
            neverFold: true,
            render: (lateAbsent: BalanceRow['lateAbsent']) =>
                lateAbsent.total ? (
                    <Tooltip
                        title={`${fmt(lateAbsent.late)} for late check-ins · ${fmt(lateAbsent.absent)} for absent days`}
                    >
                        <span className="cursor-help whitespace-nowrap tabular-nums">
                            −{fmt(lateAbsent.total)}
                        </span>
                    </Tooltip>
                ) : (
                    <Text type="secondary">0</Text>
                ),
        },
        {
            title: 'Loss of pay',
            dataIndex: 'lossOfPay',
            key: 'lossOfPay',
            width: 110,
            neverFold: true,
            render: (lossOfPay: number) =>
                lossOfPay ? (
                    <Tag color="error" bordered={false} className="m-0">
                        {fmt(lossOfPay)}
                    </Tag>
                ) : (
                    <Text type="secondary">0</Text>
                ),
        },
        {
            title: 'Action',
            dataIndex: 'employee',
            key: 'action',
            width: 150,
            neverFold: true,
            render: (_: BalanceRow['employee'], row: BalanceRow) => (
                <Button
                    size="small"
                    disabled={!Object.keys(row.types).length}
                    onClick={event => {
                        event.stopPropagation();
                        setAdjusting(row);
                    }}
                >
                    Adjust balance
                </Button>
            ),
        },
    ];

    return (
        <Flex vertical gap={10} className="min-w-0">
            <Flex gap={8} wrap align="center">
                <Input
                    allowClear
                    prefix={<SearchOutlined />}
                    placeholder="Search employees"
                    aria-label="Search employees"
                    className="w-full sm:w-[240px]"
                    value={searchText}
                    onChange={event => setSearchText(event.target.value)}
                />
                <Select
                    className="w-full sm:w-[200px]"
                    value={query.department ?? 'all'}
                    onChange={value =>
                        setQuery(current => ({
                            ...current,
                            department: value === 'all' ? null : value,
                            page: 1,
                        }))
                    }
                    options={[
                        { value: 'all', label: 'All departments' },
                        ...(data?.departments || []).map(d => ({ value: d.id, label: d.name })),
                    ]}
                    aria-label="Department"
                />
                <Select
                    className="w-full sm:w-[160px]"
                    value={query.status ?? 'all'}
                    onChange={value =>
                        setQuery(current => ({
                            ...current,
                            status: value === 'all' ? null : (value as 'ACTIVE' | 'PROBATION'),
                            page: 1,
                        }))
                    }
                    options={[
                        { value: 'all', label: 'All statuses' },
                        { value: 'ACTIVE', label: 'Active' },
                        { value: 'PROBATION', label: 'Probation' },
                    ]}
                    aria-label="Status"
                />
                <span className="flex-1" />
                <Flex align="center" gap={6}>
                    <Button icon={<UploadOutlined />} onClick={() => setUploadOpen(true)}>
                        Import opening balances
                    </Button>
                    <InfoTip
                        label="About opening balances"
                        title="For companies moving to Peko mid-year: upload each employee's balance per leave type. It replaces the leave year's opening balance; that year then gets no automatic credits."
                    />
                </Flex>
                <Button
                    icon={<DownloadOutlined />}
                    loading={exporting}
                    disabled={!data?.total}
                    onClick={download}
                >
                    Export
                </Button>
            </Flex>

            {failed && (
                <Alert
                    type="error"
                    message="Leave balances couldn’t be loaded."
                    action={
                        <Button size="small" onClick={load}>
                            Try again
                        </Button>
                    }
                />
            )}

            <div className="min-w-0 overflow-hidden rounded-lg border border-solid border-borderGray bg-white">
                <GenericTable
                    // GenericTable takes its column list once, when it mounts — before the leave
                    // types have loaded. Remount it when they arrive (or change) so they show.
                    key={(data?.columns || []).map(column => column.id).join(',')}
                    columns={columns}
                    dataSource={(data?.records || []).map(row => ({
                        ...row,
                        key: row.employee.id,
                    }))}
                    loading={loading}
                    scroll={{ x: 'max-content' }}
                    locale={{ emptyText: 'No employees yet.' }}
                    onRow={(row: BalanceRow) => ({
                        onClick: () => setOpenEmployee(row.employee.id),
                        className: 'cursor-pointer',
                    })}
                    pagination={{
                        current: query.page,
                        pageSize: data?.limit ?? 20,
                        total: data?.total ?? 0,
                        hideOnSinglePage: true,
                        showSizeChanger: false,
                        onChange: (page: number) => setQuery(current => ({ ...current, page })),
                    }}
                />
            </div>
            <Text type="secondary" className="inline-flex items-center gap-1.5 text-xs">
                Click someone for their cards and credits
                <InfoTip
                    label="About balances"
                    title="Available leaves out leave in request; allocated is this year’s entitlement plus what was carried forward. Employees on probation follow each type’s probation rule until you mark them Active."
                />
            </Text>

            {openEmployee && (
                <EmployeeLeaveDrawer
                    employeeId={openEmployee}
                    onClose={() => setOpenEmployee(null)}
                    onChanged={changed}
                />
            )}
            {adjusting && data && (
                <AdjustBalanceModal
                    employee={adjusting.employee}
                    types={data.columns
                        // Comp off only comes from approved claims (days worked): not adjustable.
                        .filter(column => column.kind !== 'COMP_OFF' && adjusting.types[column.id])
                        .map(column => ({
                            id: column.id,
                            name: column.name,
                            available: adjusting.types[column.id].available,
                        }))}
                    onClose={() => setAdjusting(null)}
                    onSaved={() => {
                        setAdjusting(null);
                        changed();
                    }}
                />
            )}
            <ConfirmationModal
                isOpen={!!confirming}
                handleCancel={() => setConfirming(null)}
                title={`Mark ${confirming?.employee.name.split(' ')[0] ?? ''} active?`}
                description="From today they’re a full employee: leave follows the normal rules."
                handleSubmit={markActive}
                isLoading={confirmBusy}
                okText="Mark active"
            />
            {uploadOpen && (
                <PayrollBulkUploadModal
                    open={uploadOpen}
                    handleCancel={() => setUploadOpen(false)}
                    onUpload={checkFile}
                    onDownloadTemplate={downloadTemplate}
                    isUploading={checking}
                    isTemplateLoading={templateLoading}
                />
            )}
        </Flex>
    );
};

export default HrBalancesTab;
