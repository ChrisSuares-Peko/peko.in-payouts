import React, { useCallback, useEffect, useState } from 'react';

import { Alert, Button, Card, Flex, Skeleton, Tag, Typography } from 'antd';

import { StatCard } from '@src/domains/employee/components/leave/LeaveOverviewCards';
import LeaveRequestDrawer, {
    DrawerTarget,
} from '@src/domains/employee/components/leave/LeaveRequestDrawer';
import TeamLeaveCalendar from '@src/domains/employee/components/team/TeamLeaveCalendar';
import { useDecisions } from '@src/domains/employee/components/team/useDecisions';
import { ApprovalRow } from '@src/domains/employee/types';
import { useAppSelector } from '@src/hooks/store';

import { HrLeaveOverview, getHrLeaveOverview } from '../../api/leaveApis/hrLeaveOverview';
import {
    decideAsHrApi,
    getHrLeaveDocument,
    getHrLeaveRequest,
} from '../../api/leaveApis/hrLeaveRequests';

const { Text } = Typography;

// Payroll → Leave → Overview, as in the prototype: four counts (Off today of N employees, Off
// this week, Waiting for you, Leave taken this month), who is off today, and the company leave
// calendar with "Leave to approve" — the same calendar and decision popups as ESS → My team,
// with the Admin / HR endpoints.

type Props = {
    reloadKey: number;
    // After a decision every tab reloads (the Requests count too).
    onChanged: () => void;
    onOpenRequests: () => void;
};

// This month in Indian time, whatever the browser's time zone.
const thisMonth = () =>
    new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
    }).format(new Date());
const fmt = (value: number) => String(Math.round(value * 100) / 100);
const big = (value: React.ReactNode) => (
    <span className="text-[22px] font-medium leading-7 text-valueText">{value}</span>
);

const HrOverviewTab = ({ reloadKey, onChanged, onOpenRequests }: Props) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const scope = { userType: role, userId: id };
    const [month, setMonth] = useState(thisMonth);
    const [data, setData] = useState<HrLeaveOverview | null>(null);
    const [failed, setFailed] = useState(false);
    const [drawer, setDrawer] = useState<DrawerTarget | null>(null);

    const load = useCallback(async () => {
        setFailed(false);
        try {
            setData(await getHrLeaveOverview({ userType: role, userId: id }, month));
        } catch {
            setFailed(true);
        }
    }, [role, id, month]);

    useEffect(() => {
        load();
    }, [load, reloadKey]);

    const { start, modals } = useDecisions(onChanged, body => decideAsHrApi(scope, body));
    const openDocument = useCallback(
        (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', requestId: string) =>
            getHrLeaveDocument({ userType: role, userId: id }, kind, requestId),
        [role, id]
    );
    const loadRequest = useCallback(
        (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', requestId: string) =>
            getHrLeaveRequest({ userType: role, userId: id }, kind, requestId),
        [role, id]
    );

    if (failed && !data) {
        return (
            <Alert
                type="error"
                message="The leave overview couldn’t be loaded."
                action={
                    <Button size="small" onClick={load}>
                        Try again
                    </Button>
                }
            />
        );
    }

    const counts = data?.counts;
    let todayText: React.ReactNode = null;
    if (data?.offDay === 'WEEKLY_OFF') todayText = 'Today is a weekly off.';
    else if (data?.offDay) todayText = `Today is a public holiday: ${data.offDay}.`;
    else if (data && !data.offToday.length) todayText = 'Everyone is in today.';

    return (
        <Flex vertical gap={14} className="min-w-0">
            {counts ? (
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard
                        label="Off today"
                        value={big(counts.offToday)}
                        note={`of ${counts.employees} employees`}
                    />
                    <StatCard
                        label="Off this week"
                        value={big(counts.offThisWeek)}
                        note={counts.offThisWeek === 1 ? 'person' : 'people'}
                    />
                    <button
                        type="button"
                        className="h-full cursor-pointer border-0 bg-transparent p-0 text-left"
                        onClick={onOpenRequests}
                    >
                        <StatCard
                            label="Waiting for you"
                            value={big(counts.waiting)}
                            note={counts.waiting === 1 ? 'request' : 'requests'}
                        />
                    </button>
                    <StatCard
                        label={`Leave taken in ${counts.monthLabel}`}
                        value={big(fmt(counts.takenThisMonth))}
                        note={counts.takenThisMonth === 1 ? 'day, approved' : 'days, approved'}
                    />
                </div>
            ) : (
                <Skeleton active paragraph={{ rows: 2 }} />
            )}

            <Card className="shadow-sm" styles={{ body: { padding: '16px 20px' } }}>
                <h3 className="m-0 mb-2 text-base font-medium text-valueText">Off today</h3>
                {!data && <Skeleton active title={false} paragraph={{ rows: 1 }} />}
                {todayText && (
                    <Text type="secondary" className="text-sm">
                        {todayText}
                    </Text>
                )}
                {data && data.offToday.length > 0 && (
                    <Flex gap={6} wrap>
                        {data.offToday.map(item => (
                            <Tag
                                key={item.employee.id}
                                bordered={false}
                                className="m-0 bg-brandSurface text-brandPrimary"
                            >
                                {item.employee.name} · {item.typeName}
                                {item.halfDay ? ' ½' : ''}
                            </Tag>
                        ))}
                    </Flex>
                )}
            </Card>

            <TeamLeaveCalendar
                data={data?.calendar ?? null}
                failed={failed}
                month={month}
                onMonth={setMonth}
                onRetry={load}
                onView={(row: ApprovalRow) => setDrawer({ kind: row.kind, id: row.id })}
                onDecide={start}
                companyView
                openDocument={openDocument}
            />

            <LeaveRequestDrawer
                key={drawer ? `${drawer.kind}:${drawer.id}` : 'closed'}
                target={drawer}
                overview={null}
                mode="APPROVER"
                loadDetail={loadRequest}
                openDocument={openDocument}
                onClose={() => setDrawer(null)}
                onOpen={setDrawer}
                onChanged={onChanged}
                onDecide={(detail, action) => {
                    setDrawer(null);
                    if (detail.employee) start(detail as ApprovalRow, action);
                }}
            />
            {modals}
        </Flex>
    );
};

export default HrOverviewTab;
