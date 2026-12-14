import React, { useCallback, useEffect, useState } from 'react';

import { DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import {
    Alert,
    Avatar,
    Button,
    DatePicker,
    Flex,
    Input,
    Segmented,
    Select,
    Tag,
    Typography,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { saveAs } from 'file-saver';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';
import LeaveRequestDrawer, {
    DrawerTarget,
} from '@src/domains/employee/components/leave/LeaveRequestDrawer';
import { initials } from '@src/domains/employee/components/team/teamText';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import useDebounce from '@src/hooks/useDebounce';
import { showToast } from '@src/slices/apiSlice';

import HrCancelLeaveModal from './HrCancelLeaveModal';
import { STATE_META, WHEN_OPTIONS, durationText } from './leaveTableText';
import {
    ApprovedLeavePage,
    ApprovedLeaveQuery,
    ApprovedLeaveRow,
    LeaveWhen,
    exportApprovedLeaves,
    getApprovedLeaves,
} from '../../api/leaveApis/hrApprovedLeave';
import { getHrLeaveDocument, getHrLeaveRequest } from '../../api/leaveApis/hrLeaveRequests';
import { getLeaveTypes } from '../../api/leaveTypes';

const { Text } = Typography;
const { RangePicker } = DatePicker;

// Payroll → Leave → Leaves, as in the prototype: all approved leave in the company (leave HR
// added and approved requests), filtered by when / leave type / dates (any overlap) / search,
// with View (the request drawer, read-only) and Cancel for leave that hasn't finished, and
// Export of the filtered table.

type Props = {
    // Bumped by the page after Add leave, so the table reloads.
    reloadKey: number;
    // After a cancel: Requests and other tabs reload too.
    onChanged: () => void;
};

const FIRST: ApprovedLeaveQuery = {
    when: 'all',
    type: null,
    from: null,
    to: null,
    search: '',
    page: 1,
};

const HrLeavesTab = ({ reloadKey, onChanged }: Props) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [query, setQuery] = useState<ApprovedLeaveQuery>(FIRST);
    const [searchText, setSearchText] = useState('');
    const search = useDebounce(searchText, 400);
    const [data, setData] = useState<ApprovedLeavePage | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [types, setTypes] = useState<{ value: string; label: string }[]>([]);
    const [exporting, setExporting] = useState(false);
    const [drawer, setDrawer] = useState<DrawerTarget | null>(null);
    const [cancelling, setCancelling] = useState<ApprovedLeaveRow | null>(null);

    const filter = (change: Partial<ApprovedLeaveQuery>) =>
        setQuery(current => ({ ...current, ...change, page: 1 }));

    useEffect(() => {
        setQuery(current =>
            current.search === search ? current : { ...current, search, page: 1 }
        );
    }, [search]);

    useEffect(() => {
        getLeaveTypes({ userType: role, userId: id }).then(result => {
            if (!result) return;
            setTypes(result.leaveTypes.map(type => ({ value: type.id, label: type.name })));
        });
    }, [role, id]);

    const load = useCallback(async () => {
        setLoading(true);
        setFailed(false);
        try {
            setData(await getApprovedLeaves({ userType: role, userId: id }, query));
        } catch {
            setFailed(true);
        } finally {
            setLoading(false);
        }
    }, [role, id, query]);

    useEffect(() => {
        load();
    }, [load, reloadKey]);

    const loadDetail = useCallback(
        (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', requestId: string) =>
            getHrLeaveRequest({ userType: role, userId: id }, kind, requestId),
        [role, id]
    );

    const openDocument = useCallback(
        (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', requestId: string) =>
            getHrLeaveDocument({ userType: role, userId: id }, kind, requestId),
        [role, id]
    );

    const download = async () => {
        setExporting(true);
        try {
            const blob = await exportApprovedLeaves({ userType: role, userId: id }, query);
            saveAs(blob, `leaves-${dayjs().format('YYYY-MM-DD')}.xlsx`);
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

    const columns: GenericColumns<ApprovedLeaveRow> = [
        {
            title: 'Name',
            dataIndex: 'employee',
            key: 'name',
            width: 220,
            neverFold: true,
            render: (_: ApprovedLeaveRow['employee'], row: ApprovedLeaveRow) => (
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
                        {row.employee.email && (
                            <Text type="secondary" ellipsis className="text-xs">
                                {row.employee.email}
                            </Text>
                        )}
                    </Flex>
                </Flex>
            ),
        },
        {
            title: 'Leave type',
            dataIndex: 'typeName',
            key: 'typeName',
            width: 130,
            render: (typeName: string) => (
                <Tag bordered={false} className="m-0 bg-brandSurface text-brandPrimary">
                    {typeName}
                </Tag>
            ),
        },
        {
            title: 'From',
            dataIndex: 'start',
            key: 'start',
            width: 120,
            render: (start: string) => (
                <Text className="whitespace-nowrap">{dayjs(start).format('D MMM YYYY')}</Text>
            ),
        },
        {
            title: 'To',
            dataIndex: 'end',
            key: 'end',
            width: 120,
            render: (end: string) => (
                <Text className="whitespace-nowrap">{dayjs(end).format('D MMM YYYY')}</Text>
            ),
        },
        {
            title: 'Duration',
            dataIndex: 'days',
            key: 'days',
            width: 120,
            render: (_: number, row: ApprovedLeaveRow) => (
                <span className="whitespace-nowrap">
                    {durationText(row)}
                    {row.lossOfPayDays > 0 && (
                        <Text type="danger" className="block text-xs">
                            {Math.round(row.lossOfPayDays * 100) / 100} loss of pay
                        </Text>
                    )}
                </span>
            ),
        },
        {
            title: 'Reason',
            dataIndex: 'reason',
            key: 'reason',
            width: 220,
            render: (reason: string | null) => (
                <span className="block max-w-[240px] whitespace-normal break-words">
                    {reason || '–'}
                </span>
            ),
        },
        {
            title: 'Applied on',
            dataIndex: 'createdAt',
            key: 'createdAt',
            width: 120,
            render: (createdAt: string) => (
                <Text className="whitespace-nowrap">{dayjs(createdAt).format('D MMM YYYY')}</Text>
            ),
        },
        { title: 'Added by', dataIndex: 'addedBy', key: 'addedBy', width: 100 },
        {
            title: 'Status',
            dataIndex: 'state',
            key: 'state',
            width: 130,
            // Always on the row (as in the prototype), never folded into the + row.
            neverFold: true,
            render: (state: ApprovedLeaveRow['state']) => (
                <Tag color={STATE_META[state].color} bordered={false} className="m-0">
                    {STATE_META[state].label}
                </Tag>
            ),
        },
        {
            title: 'Action',
            dataIndex: 'id',
            key: 'action',
            width: 150,
            neverFold: true,
            render: (_: string, row: ApprovedLeaveRow) => (
                <Flex gap={4} wrap={false}>
                    <Button
                        size="small"
                        type="text"
                        onClick={() => setDrawer({ kind: 'LEAVE', id: row.id })}
                    >
                        View
                    </Button>
                    {row.canCancel && (
                        <Button size="small" onClick={() => setCancelling(row)}>
                            Cancel
                        </Button>
                    )}
                </Flex>
            ),
        },
    ];

    const rangeValue: [Dayjs, Dayjs] | null =
        query.from && query.to ? [dayjs(query.from), dayjs(query.to)] : null;
    const total = data?.total ?? 0;
    const first = total ? (query.page - 1) * (data?.limit ?? 20) + 1 : 0;
    const last = Math.min(total, query.page * (data?.limit ?? 20));

    return (
        <Flex vertical gap={10} className="min-w-0">
            <Flex gap={8} wrap align="center">
                <div className="max-w-full overflow-x-auto">
                    <Segmented
                        value={query.when}
                        onChange={value => filter({ when: value as LeaveWhen })}
                        options={WHEN_OPTIONS.map(option => ({
                            value: option.value,
                            label: data
                                ? `${option.label} (${data.counts[option.value as LeaveWhen] ?? 0})`
                                : option.label,
                        }))}
                        aria-label="When"
                    />
                </div>
                <span className="flex-1" />
                <Select
                    className="w-full sm:w-[180px]"
                    value={query.type ?? 'all'}
                    onChange={value => filter({ type: value === 'all' ? null : value })}
                    options={[
                        { value: 'all', label: 'All leave types' },
                        ...types,
                        ...(data?.compOffType
                            ? [{ value: data.compOffType.id, label: data.compOffType.name }]
                            : []),
                        { value: 'UNPAID', label: 'Loss of pay' },
                    ]}
                    aria-label="Leave type"
                />
                {/* The same range picker the Invoices and Payroll timesheet filters use. */}
                <RangePicker
                    className="h-10 w-full rounded-lg md:w-auto"
                    value={rangeValue}
                    format="YYYY-MM-DD"
                    onChange={value =>
                        filter(
                            value?.[0] && value?.[1]
                                ? {
                                      from: value[0].format('YYYY-MM-DD'),
                                      to: value[1].format('YYYY-MM-DD'),
                                  }
                                : { from: null, to: null }
                        )
                    }
                    aria-label="Date range"
                />
                <Input
                    allowClear
                    prefix={<SearchOutlined />}
                    placeholder="Search by name, email or leave type"
                    aria-label="Search"
                    className="w-full sm:w-[260px]"
                    value={searchText}
                    onChange={event => setSearchText(event.target.value)}
                />
                <Button
                    icon={<DownloadOutlined />}
                    loading={exporting}
                    disabled={!total}
                    onClick={download}
                >
                    Export
                </Button>
            </Flex>

            {failed && (
                <Alert
                    type="error"
                    message="Leaves couldn’t be loaded."
                    action={
                        <Button size="small" onClick={load}>
                            Try again
                        </Button>
                    }
                />
            )}

            <div className="min-w-0 overflow-hidden rounded-lg border border-solid border-borderGray bg-white">
                <GenericTable
                    columns={columns}
                    dataSource={(data?.records || []).map(row => ({ ...row, key: row.id }))}
                    loading={loading}
                    locale={{
                        emptyText:
                            'No leave matches. Try another filter, or add leave for an employee.',
                    }}
                    pagination={{
                        current: query.page,
                        pageSize: data?.limit ?? 20,
                        total,
                        hideOnSinglePage: true,
                        showSizeChanger: false,
                        onChange: (page: number) => setQuery(current => ({ ...current, page })),
                    }}
                />
            </div>
            {total > 0 && (
                <Text type="secondary" className="text-xs">
                    Showing {first}–{last} of {total} leave{total === 1 ? '' : 's'}
                </Text>
            )}

            <LeaveRequestDrawer
                key={drawer ? `${drawer.kind}:${drawer.id}` : 'closed'}
                target={drawer}
                overview={null}
                mode="APPROVER"
                loadDetail={loadDetail}
                openDocument={openDocument}
                onClose={() => setDrawer(null)}
                onOpen={setDrawer}
                onChanged={load}
            />
            {cancelling && (
                <HrCancelLeaveModal
                    key={cancelling.id}
                    row={cancelling}
                    onClose={() => setCancelling(null)}
                    onDone={() => {
                        setCancelling(null);
                        load();
                        onChanged();
                    }}
                />
            )}
        </Flex>
    );
};

export default HrLeavesTab;
