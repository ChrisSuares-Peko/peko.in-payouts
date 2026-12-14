import React, { useCallback, useEffect, useState } from 'react';

import { Badge, ConfigProvider, Empty, Flex, Tabs, Typography } from 'antd';
import { useSearchParams } from 'react-router-dom';

import { useAppSelector } from '@src/hooks/store';

import { getMyApprovals, getTeamLeaveCalendar } from '../api/leaves';
import { ESS_LEAVE_THEME } from '../components/leave/essLeaveTheme';
import LeaveRequestDrawer, { DrawerTarget } from '../components/leave/LeaveRequestDrawer';
import ApprovalsTab from '../components/team/ApprovalsTab';
import TeamLeaveCalendar from '../components/team/TeamLeaveCalendar';
import { useDecisions } from '../components/team/useDecisions';
import { useMyTeamAccess } from '../hooks/useMyTeamAccess';
import { ApprovalRow, TeamCalendar } from '../types';

const { Title, Text } = Typography;

// ESS → My team (the approver's page), as in the prototype — for now Approvals and Leave
// calendar (Team today, attendance, timesheets and reimbursements come with their modules).
// Every decision goes through the approval engine; after one, the inbox, calendar and the
// Quick actions count reload.

type TeamTab = 'approvals' | 'calendar';

// This month in Indian time, whatever the browser's time zone.
const thisMonth = () =>
    new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
    }).format(new Date());

const MyTeam: React.FC = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [searchParams, setSearchParams] = useSearchParams();
    const tab: TeamTab = searchParams.get('tab') === 'calendar' ? 'calendar' : 'approvals';
    const { access, refresh: refreshAccess } = useMyTeamAccess();

    const [rows, setRows] = useState<ApprovalRow[] | null>(null);
    const [rowsFailed, setRowsFailed] = useState(false);
    const [month, setMonth] = useState(thisMonth);
    const [calendar, setCalendar] = useState<TeamCalendar | null>(null);
    const [calendarFailed, setCalendarFailed] = useState(false);
    const [drawer, setDrawer] = useState<DrawerTarget | null>(null);

    const loadRows = useCallback(async () => {
        setRowsFailed(false);
        try {
            setRows(await getMyApprovals({ userType: role, userId: id }));
        } catch {
            setRowsFailed(true);
        }
    }, [role, id]);

    const loadCalendar = useCallback(async () => {
        setCalendarFailed(false);
        try {
            setCalendar(await getTeamLeaveCalendar({ userType: role, userId: id }, month));
        } catch {
            setCalendarFailed(true);
        }
    }, [role, id, month]);

    useEffect(() => {
        loadRows();
    }, [loadRows]);
    useEffect(() => {
        if (tab === 'calendar') loadCalendar();
    }, [tab, loadCalendar]);

    const reload = useCallback(() => {
        loadRows();
        if (tab === 'calendar') loadCalendar();
        refreshAccess();
    }, [loadRows, loadCalendar, refreshAccess, tab]);

    const { start, approveMany, bulkBusy, modals } = useDecisions(reload);
    const view = (row: ApprovalRow) => setDrawer({ kind: row.kind, id: row.id });

    const noTeam = access && !access.show;
    const count = rows?.length ?? 0;

    return (
        <ConfigProvider theme={ESS_LEAVE_THEME}>
            <div className="w-full">
                <div className="mb-5">
                    <Title level={4} className="text-valueText !mb-0.5">
                        My team
                    </Title>
                    <Text className="text-xs text-titleText">
                        Approve what your team sends, and see who is off when.
                    </Text>
                </div>

                {noTeam ? (
                    <div className="rounded-lg border border-dashed border-borderGray py-10">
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
                    </div>
                ) : (
                    <Tabs
                        activeKey={tab}
                        onChange={key =>
                            setSearchParams(key === 'calendar' ? { tab: 'calendar' } : {}, {
                                replace: true,
                            })
                        }
                        items={[
                            {
                                key: 'approvals',
                                label: (
                                    <Flex align="center" gap={6}>
                                        Approvals
                                        {count > 0 && <Badge count={count} size="small" />}
                                    </Flex>
                                ),
                                children: (
                                    <ApprovalsTab
                                        rows={rows}
                                        failed={rowsFailed}
                                        onRetry={loadRows}
                                        onView={view}
                                        onDecide={start}
                                        onApproveMany={approveMany}
                                        bulkBusy={bulkBusy}
                                    />
                                ),
                            },
                            {
                                key: 'calendar',
                                label: 'Leave calendar',
                                children: (
                                    <TeamLeaveCalendar
                                        data={calendar}
                                        failed={calendarFailed}
                                        month={month}
                                        onMonth={setMonth}
                                        onRetry={loadCalendar}
                                        onView={view}
                                        onDecide={start}
                                    />
                                ),
                            },
                        ]}
                    />
                )}

                <LeaveRequestDrawer
                    key={drawer ? `${drawer.kind}:${drawer.id}` : 'closed'}
                    target={drawer}
                    overview={null}
                    mode="APPROVER"
                    onClose={() => setDrawer(null)}
                    onOpen={setDrawer}
                    onChanged={reload}
                    onDecide={(detail, action) => {
                        setDrawer(null);
                        if (detail.employee) start(detail as ApprovalRow, action);
                    }}
                />
                {modals}
            </div>
        </ConfigProvider>
    );
};

export default MyTeam;
