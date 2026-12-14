import React from 'react';

import { Card, Flex, Typography } from 'antd';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';

import { InfoTip, LeaveStatusTag } from './LeaveOverviewCards';
import { TIPS, dayDate, formatDays, fullDate } from './leaveText';
import { LeaveActivityItem } from '../../types';

const { Text } = Typography;

// ESS → Leave → Overview › Recent activity, as in the prototype: one row per thing that
// happened (request sent, approved by …, credits, late check-in deductions), newest first.

/**
 * +2.5 in green, −1 in red. `muted`: days that never changed the balance (a rejected, withdrawn
 * or cancelled request) — the plain number in grey, no + or − (prototype).
 */
export const DaysCell = ({ days, muted = false }: { days: number; muted?: boolean }) => {
    if (!days) return <Text type="secondary">–</Text>;
    if (muted)
        return (
            <Text type="secondary" className="tabular-nums">
                {formatDays(Math.abs(days))}
            </Text>
        );
    return (
        <Text type={days < 0 ? 'danger' : 'success'} className="tabular-nums">
            {days > 0 ? `+${formatDays(days)}` : `−${formatDays(-days)}`}
        </Text>
    );
};

const periodText = (period: LeaveActivityItem['period']) => {
    if (!period) return null;
    return period.start === period.end
        ? dayDate(period.start)
        : `${dayDate(period.start)} – ${dayDate(period.end)}`;
};

const columns: GenericColumns<LeaveActivityItem> = [
    {
        title: 'Date',
        dataIndex: 'at',
        key: 'at',
        width: 140,
        neverFold: true,
        render: (at: string) => <Text className="whitespace-nowrap">{fullDate(at)}</Text>,
    },
    {
        title: 'Leave type',
        dataIndex: 'typeName',
        key: 'typeName',
        width: 160,
        render: (typeName: string) => <Text className="whitespace-nowrap">{typeName}</Text>,
    },
    {
        title: 'What happened',
        dataIndex: 'what',
        key: 'what',
        neverFold: true,
        render: (what: string, item: LeaveActivityItem) => (
            <Flex vertical gap={2}>
                <Text>{what}</Text>
                {item.comment && <Text className="text-xs text-titleText">“{item.comment}”</Text>}
            </Flex>
        ),
    },
    {
        title: 'Period',
        dataIndex: 'period',
        key: 'period',
        width: 220,
        render: (period: LeaveActivityItem['period']) =>
            period ? (
                <Text className="whitespace-nowrap">{periodText(period)}</Text>
            ) : (
                <Text type="secondary">–</Text>
            ),
    },
    {
        title: 'Days (+/−)',
        dataIndex: 'days',
        key: 'days',
        width: 110,
        align: 'right',
        render: (days: number) => <DaysCell days={days} />,
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 180,
        render: (status: LeaveActivityItem['status'], item: LeaveActivityItem) =>
            status ? (
                <LeaveStatusTag status={status} waitingFor={item.waitingFor} />
            ) : (
                <Text type="secondary">–</Text>
            ),
    },
];

type Props = {
    activity: LeaveActivityItem[];
    loading: boolean;
    // A request row (leave, cancellation or change) opens the request drawer.
    onOpen: (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', id: string) => void;
};

const RecentActivityTable = ({ activity, loading, onOpen }: Props) => (
    <Card
        className="shadow-sm"
        title={<Text className="text-[13px] font-medium text-valueText">Recent activity</Text>}
        extra={<InfoTip title={TIPS.activity} label="About recent activity" />}
        styles={{ header: { borderBottom: 'none', minHeight: 48 }, body: { paddingTop: 0 } }}
    >
        <GenericTable
            columns={columns}
            dataSource={activity.map(item => ({ ...item, key: `${item.kind}:${item.id}` }))}
            loading={loading}
            locale={{ emptyText: 'Nothing has happened on your leave yet.' }}
            onRow={(item: LeaveActivityItem) =>
                item.requestId &&
                (item.kind === 'LEAVE' || item.kind === 'CHANGE' || item.kind === 'COMP_OFF')
                    ? {
                          onClick: () =>
                              onOpen(
                                  item.kind as 'LEAVE' | 'CHANGE' | 'COMP_OFF',
                                  item.requestId as string
                              ),
                          className: 'cursor-pointer',
                      }
                    : {}
            }
        />
    </Card>
);

export default RecentActivityTable;
