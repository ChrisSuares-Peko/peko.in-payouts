import React, { useEffect, useState } from 'react';

import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Alert, Badge, Button, Empty, Flex, Skeleton, Tag, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';

import RequestCard from './RequestCard';
import { ApprovalRow, DecisionAction, TeamCalendar, TeamCalendarLeave } from '../../types';

const { Text } = Typography;

// ESS → My team → Leave calendar, as in the prototype: the month (65%) with who is off each
// day — approved solid, waiting dashed, ½ for half days, "N off" — and "Leave to approve"
// (35%, same height, scrolls): each waiting request with a clash chip ("Also off: Sneha" or
// "No one else off"), "Show on calendar", and the same decisions as the inbox.

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

type Props = {
    data: TeamCalendar | null;
    failed: boolean;
    month: string;
    onMonth: (month: string) => void;
    onRetry: () => void;
    onView: (row: ApprovalRow) => void;
    onDecide: (row: ApprovalRow, action: DecisionAction) => void;
    // Payroll → Leave → Overview (company calendar): the grid shows even when nobody is on
    // leave that month, and the empty panel says what's waiting for HR.
    companyView?: boolean;
    openDocument?: (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', id: string) => Promise<Blob>;
};

// A busy day shows this many names, then "+N more" (all names on hover).
const NAMES_PER_DAY = 3;

const shiftMonth = (month: string, by: number) =>
    dayjs(`${month}-01`).add(by, 'month').format('YYYY-MM');
const startOf = (row: ApprovalRow) =>
    String((row.kind === 'LEAVE' ? row.start : row.change?.start) || '').slice(0, 10);
const halfLabel = (half: TeamCalendarLeave['halfDay']) => {
    if (half === 'FIRST_HALF') return ' (first half)';
    if (half === 'SECOND_HALF') return ' (second half)';
    return half ? ' (half day)' : '';
};

const ClashChip = ({ names }: { names: string[] }) => {
    if (!names.length)
        return (
            <Tag color="success" bordered={false} className="!m-0">
                No one else off
            </Tag>
        );
    const shown = names.slice(0, NAMES_PER_DAY).join(', ');
    const more = names.length > NAMES_PER_DAY ? ` +${names.length - NAMES_PER_DAY} more` : '';
    return (
        <Tooltip title={more ? names.join(', ') : undefined}>
            <Tag color="warning" bordered={false} className="!m-0 whitespace-normal">
                Also off: {shown}
                {more}
            </Tag>
        </Tooltip>
    );
};

const NoTeam = () => (
    <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={
            <Flex vertical gap={2}>
                <Text strong>No one reports to you yet</Text>
                <Text type="secondary">
                    Your direct reports and their requests will show up here.
                </Text>
            </Flex>
        }
    />
);

const TeamLeaveCalendar = ({
    data,
    failed,
    month,
    onMonth,
    onRetry,
    onView,
    onDecide,
    companyView = false,
    openDocument,
}: Props) => {
    // "Show on calendar": the request picked in the panel, highlighted for a moment.
    const [highlight, setHighlight] = useState<string | null>(null);
    useEffect(() => {
        if (!highlight) return undefined;
        const timer = setTimeout(() => setHighlight(null), 4000);
        return () => clearTimeout(timer);
    }, [highlight]);

    const ready = data && data.month === month ? data : null;
    const days: string[] = [];
    if (ready) {
        for (let d = dayjs(ready.start); !d.isAfter(dayjs(ready.end)); d = d.add(1, 'day'))
            days.push(d.format('YYYY-MM-DD'));
    }
    const lead = days.length ? (dayjs(days[0]).day() + 6) % 7 : 0; // Monday first
    const cells: (string | null)[] = [...Array.from({ length: lead }, () => null), ...days];
    while (cells.length % 7) cells.push(null);

    const holidayOn = new Map(
        (ready?.holidays || []).map(holiday => [holiday.date, holiday.title])
    );
    const isOff = (date: string) =>
        !!ready && (ready.weeklyOffs.includes(dayjs(date).day()) || holidayOn.has(date));
    const offOn = (date: string) =>
        isOff(date)
            ? []
            : (ready?.leaves || []).filter(leave => leave.start <= date && leave.end >= date);

    const waiting = (data?.waiting || [])
        .filter(row => row.alsoOff !== null && row.alsoOff !== undefined)
        .sort((a, b) => startOf(a).localeCompare(startOf(b)));

    const panel = (
        <section
            aria-label="Leave to approve"
            className="flex h-full min-h-0 flex-col rounded-lg border border-solid border-borderGray bg-white"
        >
            <div className="px-4 pb-2 pt-4">
                <Flex align="center" gap={8}>
                    <h3 className="m-0 text-base font-medium text-valueText">Leave to approve</h3>
                    <span className="flex-1" />
                    {waiting.length > 0 && <Badge count={waiting.length} />}
                </Flex>
                <Text type="secondary" className="text-xs">
                    Check who else is off before you approve.
                </Text>
            </div>
            <div className="max-h-[420px] min-h-0 flex-1 overflow-y-auto px-3 pb-3 lg:max-h-none">
                {!data && <Skeleton active paragraph={{ rows: 4 }} className="px-1" />}
                {data && waiting.length === 0 && (
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        className="!my-6"
                        description={
                            <Flex vertical gap={2}>
                                <Text strong>Nothing to approve</Text>
                                <Text type="secondary">
                                    {companyView
                                        ? 'Leave requests waiting for Admin / HR show up here.'
                                        : 'New leave requests from your team show up here.'}
                                </Text>
                            </Flex>
                        }
                    />
                )}
                {waiting.map(row => (
                    <div
                        key={`${row.kind}:${row.id}`}
                        className="flex flex-col gap-1.5 border-0 border-b border-solid border-borderGray py-2.5 last:border-b-0"
                    >
                        <Flex align="center" gap={6} wrap className="px-1">
                            <ClashChip names={row.alsoOff || []} />
                            <span className="flex-1" />
                            {row.onCalendar !== false && (
                                <Button
                                    type="link"
                                    size="small"
                                    className="!px-0"
                                    onClick={() => {
                                        onMonth(startOf(row).slice(0, 7));
                                        setHighlight(row.kind === 'LEAVE' ? row.id : null);
                                    }}
                                >
                                    Show on calendar
                                </Button>
                            )}
                        </Flex>
                        <RequestCard
                            row={row}
                            onView={() => onView(row)}
                            onDecide={action => onDecide(row, action)}
                            openDocument={openDocument}
                        />
                    </div>
                ))}
            </div>
        </section>
    );

    return (
        <Flex vertical gap={12} className="min-w-0">
            <Flex align="center" gap={8} wrap>
                <Button
                    size="small"
                    icon={<LeftOutlined />}
                    aria-label="Previous month"
                    onClick={() => onMonth(shiftMonth(month, -1))}
                />
                <Text className="min-w-[120px] text-center font-medium">
                    {dayjs(`${month}-01`).format('MMMM YYYY')}
                </Text>
                <Button
                    size="small"
                    icon={<RightOutlined />}
                    aria-label="Next month"
                    onClick={() => onMonth(shiftMonth(month, 1))}
                />
                <span className="flex-1" />
                <Text type="secondary" className="text-xs">
                    Solid = approved · dashed = waiting for approval · ½ = half day
                </Text>
            </Flex>

            {failed && !ready && (
                <Alert
                    type="error"
                    message="The leave calendar couldn’t be loaded."
                    action={
                        <Button size="small" onClick={onRetry}>
                            Try again
                        </Button>
                    }
                />
            )}

            <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
                {!ready && !failed && <Skeleton active paragraph={{ rows: 6 }} />}
                {ready && ready.people.length === 0 && !companyView && (
                    <div className="rounded-lg border border-solid border-borderGray bg-white py-10">
                        <NoTeam />
                    </div>
                )}
                {ready && (ready.people.length > 0 || companyView) && (
                    <div className="overflow-x-auto rounded-lg border border-solid border-borderGray bg-white p-2">
                        <div className="grid min-w-[640px] grid-cols-7 gap-1">
                            {WEEKDAYS.map(name => (
                                <div
                                    key={name}
                                    className="px-1 py-1 text-center text-xs font-medium text-titleText"
                                >
                                    {name}
                                </div>
                            ))}
                            {cells.map((date, index) => {
                                if (!date) return <div key={`blank-${index}`} />;
                                const off = isOff(date);
                                const away = offOn(date);
                                const today = date === ready.today;
                                return (
                                    <div
                                        key={date}
                                        className={`flex min-h-[86px] min-w-0 flex-col gap-1 rounded-lg border border-solid p-1.5 ${off ? 'border-transparent bg-bgGray' : 'border-borderGray'} ${today ? '!border-brandPrimary' : ''}`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span
                                                className={`text-xs ${today ? 'font-semibold text-brandPrimary' : 'text-titleText'}`}
                                            >
                                                {dayjs(date).date()}
                                            </span>
                                            {away.length > 0 && (
                                                <span className="text-[10px] font-medium text-brandPrimary">
                                                    {away.length} off
                                                </span>
                                            )}
                                        </div>
                                        {holidayOn.has(date) && (
                                            <span
                                                className="truncate text-[10px] text-titleText"
                                                title={holidayOn.get(date)}
                                            >
                                                {holidayOn.get(date)}
                                            </span>
                                        )}
                                        {away.slice(0, NAMES_PER_DAY).map(leave => (
                                            <Tooltip
                                                key={`${leave.id}-${date}`}
                                                title={`${leave.employee.name} · ${leave.typeName}${halfLabel(leave.halfDay)} · ${leave.approved ? 'approved' : 'waiting for approval'}`}
                                            >
                                                <span
                                                    className={`truncate rounded px-1.5 py-0.5 text-[11px] ${
                                                        leave.approved
                                                            ? 'bg-brandSurface text-brandPrimary'
                                                            : 'border border-dashed border-borderGray bg-white text-titleText'
                                                    } ${highlight === leave.id ? 'ring-2 ring-brandPrimary' : ''}`}
                                                >
                                                    {leave.employee.name.split(' ')[0]}
                                                    {leave.halfDay ? ' ½' : ''}
                                                </span>
                                            </Tooltip>
                                        ))}
                                        {away.length > NAMES_PER_DAY && (
                                            <Tooltip
                                                title={away
                                                    .slice(NAMES_PER_DAY)
                                                    .map(
                                                        leave =>
                                                            `${leave.employee.name}${leave.halfDay ? ' ½' : ''}`
                                                    )
                                                    .join(', ')}
                                            >
                                                <span className="cursor-help text-[11px] text-titleText">
                                                    +{away.length - NAMES_PER_DAY} more
                                                </span>
                                            </Tooltip>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
                <div className="relative min-w-0 lg:min-h-[420px]">
                    <div className="lg:absolute lg:inset-0">{panel}</div>
                </div>
            </div>
        </Flex>
    );
};

export default TeamLeaveCalendar;
