import React, { useCallback, useEffect, useState } from 'react';

import { ArrowLeftOutlined, PlusOutlined } from '@ant-design/icons';
import {
    Alert,
    Button,
    Card,
    DatePicker,
    Flex,
    Segmented,
    Select,
    Skeleton,
    Typography,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';
import { useAppSelector } from '@src/hooks/store';

import { LeaveStatusTag, StatCard } from './LeaveOverviewCards';
import {
    LOG_SHOW_OPTIONS,
    LOG_STATUS_OPTIONS,
    formatDays,
    fullDate,
    logPeriodText,
    typeSummaryText,
} from './leaveText';
import { DaysCell } from './RecentActivityTable';
import { getLeaveTypeDetails } from '../../api/leaves';
import {
    LeaveLogRow,
    LeaveLogShow,
    LeaveLogStatusFilter,
    LeaveTypeDetails as Details,
    LeaveTypeDetailsQuery,
} from '../../types';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

// ESS → Leave → Leave type details (View details on a yearly card), as in the prototype:
// ← type name (the arrow goes back) · Apply for leave; four cards and a summary line for this leave year; one log
// of every movement (leave, credits, deductions). The log shows this leave year until the
// employee picks a date range. A leave row opens the request drawer.

type Props = {
    typeId: string;
    // Bumped by the page after any change (apply, withdraw, cancel…) so the numbers reload.
    reloadKey: number;
    onBack: () => void;
    onApply: (typeId: string) => void;
    onOpenRequest: (id: string, kind?: 'LEAVE' | 'COMP_OFF') => void;
    onNotFound: (message: string) => void;
    // Payroll → Leave → Balances (one employee, for HR): where the page loads from, and no
    // page header (the HR drawer has its own).
    loadDetails?: (typeId: string, query: LeaveTypeDetailsQuery) => Promise<Details>;
    embedded?: boolean;
};

const FIRST_PAGE: LeaveTypeDetailsQuery = {
    show: 'ALL',
    status: 'ANY',
    from: null,
    to: null,
    page: 1,
};

const columns: GenericColumns<LeaveLogRow> = [
    {
        title: 'Date',
        dataIndex: 'at',
        key: 'at',
        width: 130,
        neverFold: true,
        render: (at: string) => <Text className="whitespace-nowrap">{fullDate(at)}</Text>,
    },
    {
        title: 'Entry',
        dataIndex: 'entry',
        key: 'entry',
        neverFold: true,
        render: (entry: string) => <Text className="whitespace-nowrap">{entry}</Text>,
    },
    {
        title: 'Period',
        dataIndex: 'period',
        key: 'period',
        width: 230,
        render: (_: LeaveLogRow['period'], row: LeaveLogRow) => {
            const text = logPeriodText(row.period, row.periodUnit, row.halfDay);
            return text ? (
                <Text className="whitespace-nowrap">{text}</Text>
            ) : (
                <Text type="secondary">–</Text>
            );
        },
    },
    {
        title: 'Days (+/−)',
        dataIndex: 'days',
        key: 'days',
        width: 110,
        align: 'right',
        render: (days: number, row: LeaveLogRow) => <DaysCell days={days} muted={!row.counted} />,
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 170,
        render: (status: LeaveLogRow['status'], row: LeaveLogRow) => (
            <LeaveStatusTag status={status} waitingFor={row.waitingFor} />
        ),
    },
    {
        title: 'Reason',
        dataIndex: 'reason',
        key: 'reason',
        width: 200,
        render: (reason: string | null) =>
            reason ? (
                <Text className="block max-w-[200px] truncate" title={reason}>
                    {reason}
                </Text>
            ) : (
                <Text type="secondary">–</Text>
            ),
    },
];

const LeaveTypeDetails = ({
    typeId,
    reloadKey,
    onBack,
    onApply,
    onOpenRequest,
    onNotFound,
    loadDetails,
    embedded = false,
}: Props) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [query, setQuery] = useState<LeaveTypeDetailsQuery>(FIRST_PAGE);
    const [data, setData] = useState<Details | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    // A different leave type starts from this leave year again.
    useEffect(() => {
        setQuery(FIRST_PAGE);
        setData(null);
    }, [typeId]);

    const load = useCallback(async () => {
        setLoading(true);
        setFailed(false);
        try {
            setData(
                await (loadDetails
                    ? loadDetails(typeId, query)
                    : getLeaveTypeDetails({ userType: role, userId: id }, typeId, query))
            );
        } catch (error: any) {
            if (error?.response?.status === 404) {
                onNotFound(error?.response?.data?.message || 'This leave type isn’t available.');
                return;
            }
            setFailed(true);
        } finally {
            setLoading(false);
        }
    }, [role, id, typeId, query, onNotFound, loadDetails]);

    useEffect(() => {
        load();
    }, [load, reloadKey]);

    // Any filter change goes back to page 1.
    const filter = (change: Partial<LeaveTypeDetailsQuery>) =>
        setQuery(current => ({ ...current, ...change, page: 1 }));
    const onRange = (range: [Dayjs | null, Dayjs | null] | null) => {
        if (range?.[0] && range?.[1])
            filter({ from: range[0].format('YYYY-MM-DD'), to: range[1].format('YYYY-MM-DD') });
        else filter({ from: null, to: null });
    };

    const name = data?.type.name || '';
    const header = (
        <Flex justify="space-between" align="center" gap={12} wrap>
            <Flex align="center" gap={6} className="min-w-0">
                <Button
                    type="text"
                    size="small"
                    icon={<ArrowLeftOutlined />}
                    aria-label="Back to Leave"
                    onClick={onBack}
                />
                <Title level={4} className="text-valueText !mb-0 truncate">
                    {name}
                </Title>
            </Flex>
            <Button
                type="primary"
                icon={<PlusOutlined />}
                disabled={!data || data.type.notAvailable}
                onClick={() => onApply(typeId)}
            >
                Apply for leave
            </Button>
        </Flex>
    );

    if (failed && !data) {
        return (
            <Flex vertical gap={16}>
                {!embedded && header}
                <Alert
                    type="error"
                    message="This leave type couldn’t be loaded."
                    action={
                        <Button size="small" onClick={load}>
                            Try again
                        </Button>
                    }
                />
            </Flex>
        );
    }

    if (!data) {
        return (
            <Flex vertical gap={16}>
                {!embedded && header}
                <Skeleton active paragraph={{ rows: 8 }} />
            </Flex>
        );
    }

    const { cards } = data;
    const isCompOff = data.type.kind === 'COMP_OFF';
    const carryNote =
        cards.carryForwardLimit === null
            ? 'No carry forward'
            : `Limit ${formatDays(cards.carryForwardLimit)} days`;
    const showOptions = LOG_SHOW_OPTIONS.map(option => ({
        value: option.value,
        label: `${option.label} (${data.counts[option.value] ?? 0})`,
    }));
    const rangeValue: [Dayjs, Dayjs] | null =
        query.from && query.to ? [dayjs(query.from), dayjs(query.to)] : null;
    let showing = `Showing this leave year (${fullDate(data.leaveYear.start)} – ${fullDate(data.leaveYear.end)})`;
    if (data.range.custom)
        showing = `Showing ${fullDate(data.range.from)} – ${fullDate(data.range.to)}`;
    else if (isCompOff) showing = 'Showing everything';

    return (
        <Flex vertical gap={16} className="min-w-0">
            {!embedded && header}

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard
                    label="Available"
                    value={
                        <>
                            <span className="text-[22px] font-medium leading-7 text-valueText">
                                {formatDays(cards.available)}
                            </span>
                            <span className="text-[13px] text-titleText">
                                {' '}
                                of {formatDays(cards.total)}
                            </span>
                        </>
                    }
                    note={
                        data.type.notAvailable ? (
                            <Text type="warning" className="text-xs">
                                Not available during probation
                            </Text>
                        ) : undefined
                    }
                />
                <StatCard
                    label={isCompOff ? 'Used' : 'Approved'}
                    value={
                        <span className="text-[22px] font-medium leading-7 text-valueText">
                            {formatDays(cards.approved)}
                        </span>
                    }
                    note="Taken or booked"
                />
                <StatCard
                    label="In request"
                    value={
                        <span className="text-[22px] font-medium leading-7 text-valueText">
                            {formatDays(cards.inRequest)}
                        </span>
                    }
                    note="Waiting for approval"
                />
                {isCompOff ? (
                    <StatCard
                        label="Expired"
                        value={
                            <span className="text-[22px] font-medium leading-7 text-valueText">
                                {formatDays(cards.expired ?? 0)}
                            </span>
                        }
                        note="Not used in time"
                    />
                ) : (
                    <StatCard
                        label="Carried forward"
                        value={
                            <span className="text-[22px] font-medium leading-7 text-valueText">
                                {formatDays(cards.carriedForward)}
                            </span>
                        }
                        note={carryNote}
                    />
                )}
            </div>

            <Text className="text-[13px] text-titleText">{typeSummaryText(data)}</Text>

            {failed && (
                <Alert
                    type="error"
                    message="The log couldn’t be updated."
                    action={
                        <Button size="small" onClick={load}>
                            Try again
                        </Button>
                    }
                />
            )}

            <Card className="shadow-sm" styles={{ body: { padding: 0 } }}>
                <Flex vertical gap={8} className="px-4 pb-2 pt-4">
                    <Flex justify="space-between" align="center" gap={12} wrap>
                        <div className="max-w-full overflow-x-auto">
                            <Segmented
                                options={showOptions}
                                value={query.show}
                                onChange={value => filter({ show: value as LeaveLogShow })}
                                aria-label="Show"
                            />
                        </div>
                        <Flex align="center" gap={8} wrap>
                            <Select
                                className="w-44"
                                options={LOG_STATUS_OPTIONS}
                                value={query.status}
                                onChange={value =>
                                    filter({ status: value as LeaveLogStatusFilter })
                                }
                                aria-label="Status"
                            />
                            <RangePicker
                                value={rangeValue}
                                format="D MMM YYYY"
                                onChange={value =>
                                    onRange(value as [Dayjs | null, Dayjs | null] | null)
                                }
                                aria-label="Date range"
                            />
                        </Flex>
                    </Flex>
                    <Text className="text-xs text-titleText">
                        {showing}
                        {data.creditsFrom
                            ? ` · credits before ${fullDate(data.creditsFrom)} aren’t shown`
                            : ''}
                    </Text>
                </Flex>
                <GenericTable
                    columns={columns}
                    dataSource={data.records.map(row => ({ ...row, key: row.id }))}
                    loading={loading}
                    locale={{ emptyText: `Nothing in ${name} matches these filters.` }}
                    onRow={(row: LeaveLogRow) =>
                        row.requestId
                            ? {
                                  onClick: () =>
                                      onOpenRequest(
                                          row.requestId as string,
                                          row.requestKind === 'COMP_OFF' ? 'COMP_OFF' : 'LEAVE'
                                      ),
                                  className: 'cursor-pointer',
                              }
                            : {}
                    }
                    pagination={{
                        current: data.page,
                        pageSize: data.limit,
                        total: data.total,
                        hideOnSinglePage: true,
                        onChange: (page: number) => setQuery(current => ({ ...current, page })),
                    }}
                />
            </Card>
        </Flex>
    );
};

export default LeaveTypeDetails;
