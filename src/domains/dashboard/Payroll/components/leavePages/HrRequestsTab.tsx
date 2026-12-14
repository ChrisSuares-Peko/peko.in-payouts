import React, { useCallback, useEffect, useState } from 'react';

import { BellOutlined } from '@ant-design/icons';
import {
    Alert,
    Button,
    Checkbox,
    Empty,
    Flex,
    Pagination,
    Segmented,
    Skeleton,
    Tag,
    Typography,
} from 'antd';

import LeaveRequestDrawer, {
    DrawerTarget,
} from '@src/domains/employee/components/leave/LeaveRequestDrawer';
import RequestCard from '@src/domains/employee/components/team/RequestCard';
import { INBOX_FOOTNOTE, firstName } from '@src/domains/employee/components/team/teamText';
import { useDecisions } from '@src/domains/employee/components/team/useDecisions';
import { ApprovalRow } from '@src/domains/employee/types';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    HrRequestRow,
    HrRequestView,
    HrRequestsPage,
    decideAsHrApi,
    getHrLeaveDocument,
    getHrLeaveRequest,
    getHrLeaveRequests,
    hrCancelCompOffApi,
    remindHrRequestApi,
} from '../../api/leaveApis/hrLeaveRequests';

const { Text } = Typography;

// Payroll → Leave → Requests, as in the prototype: views by the approval setup (Waiting for
// you · With managers / approvers · Update requested · Rejected · All) with counts; the same
// request cards and decision popups as ESS → My team; a department clash chip on each row;
// "Waiting for Priya. You can decide once they approve." + Remind on rows still with someone
// else; Remind employee on rows sent back for an update.

type Props = {
    // Bumped by the page after Add leave etc., so the lists reload.
    reloadKey: number;
    // The page shows the "Waiting for you" count on the tab.
    onCount: (count: number) => void;
    // After a decision: the page reloads every tab (this one through reloadKey).
    onChanged?: () => void;
};

const keyOf = (row: ApprovalRow) => `${row.kind}:${row.id}`;

const ClashChip = ({ clash }: { clash: HrRequestRow['clash'] }) => {
    if (!clash?.department) return null;
    return clash.names.length ? (
        <Tag color="warning" bordered={false} className="!m-0 whitespace-normal">
            Also off in {clash.department}: {clash.names.join(', ')}
        </Tag>
    ) : (
        <Tag color="success" bordered={false} className="!m-0">
            No one else off in {clash.department}
        </Tag>
    );
};

const HrRequestsTab = ({ reloadKey, onCount, onChanged }: Props) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [view, setView] = useState<HrRequestView | null>(null);
    const [page, setPage] = useState(1);
    const [data, setData] = useState<HrRequestsPage | null>(null);
    const [failed, setFailed] = useState(false);
    const [selected, setSelected] = useState<Record<string, boolean>>({});
    const [drawer, setDrawer] = useState<DrawerTarget | null>(null);
    const [reminding, setReminding] = useState<string | null>(null);

    const scope = { userType: role, userId: id };
    const load = useCallback(async () => {
        setFailed(false);
        try {
            const next = await getHrLeaveRequests({ userType: role, userId: id }, view, page);
            setData(next);
            setSelected({});
            onCount(next.views.find(v => v.key === 'waiting')?.count ?? 0);
        } catch {
            setFailed(true);
        }
    }, [role, id, view, page, onCount]);

    useEffect(() => {
        load();
    }, [load, reloadKey]);

    const { start, approveMany, bulkBusy, modals } = useDecisions(onChanged || load, body =>
        decideAsHrApi(scope, body)
    );
    const openDocument = useCallback(
        (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', requestId: string) =>
            getHrLeaveDocument({ userType: role, userId: id }, kind, requestId),
        [role, id]
    );
    const loadDetail = useCallback(
        (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', requestId: string) =>
            getHrLeaveRequest({ userType: role, userId: id }, kind, requestId),
        [role, id]
    );

    const remind = async (row: HrRequestRow) => {
        setReminding(keyOf(row));
        try {
            const message = await remindHrRequestApi(scope, row.kind, row.id);
            dispatch(showToast({ description: message, variant: 'success' }));
        } catch (error: any) {
            dispatch(
                showToast({
                    description: error?.response?.data?.message || 'The reminder couldn’t be sent.',
                    variant: 'error',
                })
            );
        } finally {
            setReminding(null);
        }
    };

    if (failed && !data) {
        return (
            <Alert
                type="error"
                message="Leave requests couldn’t be loaded."
                action={
                    <Button size="small" onClick={load}>
                        Try again
                    </Button>
                }
            />
        );
    }
    if (!data) return <Skeleton active paragraph={{ rows: 4 }} />;

    const current = data.view;
    const decidable = data.records.filter(row => row.canDecide);
    const chosen = decidable.filter(row => selected[keyOf(row)]);
    const allChosen = decidable.length > 0 && chosen.length === decidable.length;

    return (
        <Flex vertical gap={12} className="min-w-0">
            <div className="max-w-full overflow-x-auto">
                <Segmented
                    value={current}
                    onChange={value => {
                        setView(value as HrRequestView);
                        setPage(1);
                    }}
                    options={data.views.map(v => ({
                        value: v.key,
                        label: `${v.label} (${v.count})`,
                    }))}
                    aria-label="Request view"
                />
            </div>

            {current === 'waiting' && decidable.length > 0 && (
                <Flex
                    align="center"
                    gap={10}
                    wrap
                    className="rounded-lg border border-solid border-borderGray bg-bgGray px-3 py-2"
                >
                    <Checkbox
                        checked={allChosen}
                        indeterminate={!allChosen && chosen.length > 0}
                        onChange={event =>
                            setSelected(
                                event.target.checked
                                    ? Object.fromEntries(decidable.map(row => [keyOf(row), true]))
                                    : {}
                            )
                        }
                    >
                        Select all
                    </Checkbox>
                    <span className="flex-1" />
                    <Button
                        type="primary"
                        disabled={!chosen.length}
                        loading={bulkBusy}
                        onClick={() => approveMany(chosen)}
                    >
                        Approve selected{chosen.length ? ` (${chosen.length})` : ''}
                    </Button>
                </Flex>
            )}

            {data.records.length === 0 ? (
                <div className="rounded-lg border border-dashed border-borderGray py-10">
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={
                            <Flex vertical gap={2}>
                                <Text strong>
                                    {current === 'waiting'
                                        ? 'Nothing waiting for you'
                                        : 'Nothing here'}
                                </Text>
                                <Text type="secondary">
                                    {current === 'waiting'
                                        ? 'Requests that need your team’s decision show up here.'
                                        : 'Try another filter.'}
                                </Text>
                            </Flex>
                        }
                    />
                </div>
            ) : (
                <Flex vertical gap={12}>
                    {data.records.map(row => {
                        const withSomeone = row.status === 'PENDING' && !row.canDecide;
                        const sentBack = row.status === 'UPDATE_REQUESTED';
                        const waitingWith = row.waitingFor?.name || 'the approver';
                        return (
                            <div
                                key={keyOf(row)}
                                className="grid min-w-0 grid-cols-[28px_minmax(0,1fr)] items-start gap-2"
                            >
                                {row.canDecide ? (
                                    <Checkbox
                                        className="mt-5 justify-self-center"
                                        aria-label="Select"
                                        checked={!!selected[keyOf(row)]}
                                        onChange={event =>
                                            setSelected(prev => ({
                                                ...prev,
                                                [keyOf(row)]: event.target.checked,
                                            }))
                                        }
                                    />
                                ) : (
                                    <span />
                                )}
                                <Flex vertical gap={6} className="min-w-0">
                                    {(row.clash?.department || withSomeone || sentBack) && (
                                        <Flex align="center" gap={8} wrap>
                                            <ClashChip clash={row.clash} />
                                            <span className="flex-1" />
                                            {withSomeone && (
                                                <>
                                                    <Text type="secondary" className="text-xs">
                                                        Waiting for {waitingWith}. You can decide
                                                        once they approve.
                                                    </Text>
                                                    <Button
                                                        size="small"
                                                        icon={<BellOutlined />}
                                                        loading={reminding === keyOf(row)}
                                                        onClick={() => remind(row)}
                                                    >
                                                        Remind {firstName(waitingWith)}
                                                    </Button>
                                                </>
                                            )}
                                            {sentBack && (
                                                <Button
                                                    size="small"
                                                    icon={<BellOutlined />}
                                                    loading={reminding === keyOf(row)}
                                                    onClick={() => remind(row)}
                                                >
                                                    Remind employee
                                                </Button>
                                            )}
                                        </Flex>
                                    )}
                                    <RequestCard
                                        row={row}
                                        onView={() => setDrawer({ kind: row.kind, id: row.id })}
                                        onDecide={action => start(row, action)}
                                        openDocument={openDocument}
                                    />
                                </Flex>
                            </div>
                        );
                    })}
                </Flex>
            )}

            {data.total > data.limit && (
                <Pagination
                    className="self-end"
                    current={data.page}
                    pageSize={data.limit}
                    total={data.total}
                    showSizeChanger={false}
                    onChange={setPage}
                />
            )}

            <Text type="secondary" className="text-xs">
                {INBOX_FOOTNOTE}
            </Text>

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
                onHrCancelCompOff={(claimId, reason) =>
                    hrCancelCompOffApi({ userType: role, userId: id }, claimId, reason)
                }
                onDecide={(detail, action) => {
                    setDrawer(null);
                    if (detail.employee) start(detail as ApprovalRow, action);
                }}
            />
            {modals}
        </Flex>
    );
};

export default HrRequestsTab;
