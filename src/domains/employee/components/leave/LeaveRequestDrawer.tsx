import React, { ReactNode, useCallback, useEffect, useState } from 'react';

import { CloseOutlined } from '@ant-design/icons';
import { Alert, Button, Drawer, Flex, Grid, Input, Modal, Skeleton, Steps, Typography } from 'antd';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import CancelLeaveModal from './CancelLeaveModal';
import CompOffRequestModal from './CompOffRequestModal';
import { openDocumentBlob } from './LeaveDocumentPicker';
import { LeaveStatusTag } from './LeaveOverviewCards';
import LeaveRequestModal from './LeaveRequestModal';
import { dayDate, dayTypeText, daysText, historyText, istDate, istDateTime } from './leaveText';
import {
    getApprovalRequest,
    getLeaveDocument,
    getMyRequest,
    withdrawChangeApi,
    withdrawCompOffApi,
    withdrawLeaveApi,
} from '../../api/leaves';
import { DecisionAction, LeaveOverview, LeaveRequestDetail, RequestStep } from '../../types';
import { balanceLine } from '../team/teamText';

const { Text, Link } = Typography;

// ESS → Leave › the request drawer, as in the prototype: details, banners (update requested,
// a cancellation / change waiting), the approval chain, the history, and the actions the
// request's state allows. Opened from My requests and from the Overview.

export type DrawerTarget = { kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF'; id: string };

type Props = {
    target: DrawerTarget | null;
    overview: LeaveOverview | null;
    onClose: () => void;
    onOpen: (target: DrawerTarget) => void;
    onChanged: () => void;
    // APPROVER (My team → View): the request as its approver sees it — who asked, their
    // balance, and Reject / Ask for update / Approve while it's waiting for them.
    mode?: 'OWN' | 'APPROVER';
    onDecide?: (detail: LeaveRequestDetail, action: DecisionAction) => void;
    // Where an approver's view loads from (default: the ESS approver endpoint); Payroll → Leave
    // passes the Admin / HR one.
    loadDetail?: (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', id: string) => Promise<LeaveRequestDetail>;
    // Where an attached document opens from (default: ESS; Payroll passes the HR route).
    openDocument?: (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', id: string) => Promise<Blob>;
    // Payroll → Leave (Admin / HR): cancel an approved comp off claim with a reason (approved by
    // mistake), while none of it is used. Resolves to the message to show.
    onHrCancelCompOff?: (claimId: string, reason: string) => Promise<string>;
};

const DRAWER_WIDTH = 520;
const day = (value: string | null | undefined) => (value ? String(value).slice(0, 10) : '');
const dates = (start?: string | null, end?: string | null) =>
    day(start) === day(end) ? dayDate(day(start)) : `${dayDate(day(start))} – ${dayDate(day(end))}`;
const typeName = (ref?: { id: string; name: string } | null) =>
    !ref || ref.id === 'UNPAID' ? 'Loss of pay' : ref.name;
const CHILD_TEXT: Record<string, string> = {
    FIRST: 'First child',
    SECOND: 'Second child',
    THIRD_PLUS: 'Third child or later',
};
const KIND_TEXT = { HOLIDAY: 'Public holiday', WEEKLY_OFF: 'Weekly off' };
const hoursText = (hours: number) => {
    const whole = Math.floor(hours);
    const minutes = Math.round((hours - whole) * 60);
    return minutes ? `${whole}h ${minutes}m` : `${whole}h`;
};
const clockText = (at: string | null) =>
    at
        ? new Intl.DateTimeFormat('en-IN', {
              timeZone: 'Asia/Kolkata',
              hour: 'numeric',
              minute: '2-digit',
              hour12: true,
          }).format(new Date(at))
        : '–';

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="grid grid-cols-[120px_1fr] gap-3 border-0 border-b border-solid border-borderGray py-2 text-sm last:border-b-0">
        <Text type="secondary">{label}</Text>
        <span className="min-w-0 break-words text-valueText">{children}</span>
    </div>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className="flex flex-col gap-1">
        <h4 className="m-0 text-sm font-medium text-valueText">{title}</h4>
        {children}
    </section>
);

const STEP_STATUS: Record<RequestStep['state'], 'finish' | 'process' | 'wait' | 'error'> = {
    APPROVED: 'finish',
    WAITING: 'process',
    UPDATE_REQUESTED: 'process',
    REJECTED: 'error',
    UPCOMING: 'wait',
    SKIPPED: 'wait',
};

const stepNote = (step: RequestStep) => {
    if (step.state === 'SKIPPED') return `Skipped: ${step.skipText || 'no one to ask'}`;
    if (step.state === 'WAITING') return 'Waiting for a decision';
    if (step.state === 'UPCOMING') return 'Next';
    const what = {
        APPROVED: 'Approved',
        REJECTED: 'Rejected',
        UPDATE_REQUESTED: 'Asked for an update',
    }[step.state];
    return `${what}${step.decidedAt ? ` · ${istDateTime(step.decidedAt)}` : ''}`;
};

const ApprovalChain = ({ detail }: { detail: LeaveRequestDetail }) => {
    // Requests from before the approval engine: one Admin / HR decision.
    const steps: RequestStep[] = detail.chain.length
        ? detail.chain
        : [
              {
                  level: 'HR_FALLBACK',
                  levelLabel: 'Admin / HR',
                  approverType: 'HR',
                  approver: null,
                  name: 'Admin / HR',
                  state:
                      ({ APPROVED: 'APPROVED', REJECTED: 'REJECTED', PENDING: 'WAITING' }[
                          detail.status as string
                      ] as RequestStep['state']) || 'UPCOMING',
                  skipReason: null,
                  skipText: null,
                  decidedBy: null,
                  decidedAt: null,
                  comment: null,
              },
          ];
    return (
        <Steps
            direction="vertical"
            size="small"
            items={steps.map(step => ({
                status: STEP_STATUS[step.state],
                title: (
                    <Text
                        className={step.state === 'SKIPPED' ? 'text-titleText' : 'text-valueText'}
                    >
                        {step.name}
                    </Text>
                ),
                description: (
                    <Flex vertical>
                        <Text className="text-xs text-titleText">
                            {step.levelLabel} · {stepNote(step)}
                        </Text>
                        {step.comment && (
                            <Text className="text-xs text-valueText">“{step.comment}”</Text>
                        )}
                    </Flex>
                ),
            }))}
        />
    );
};

const LeaveRequestDrawer = ({
    target,
    overview,
    onClose,
    onOpen,
    onChanged,
    mode = 'OWN',
    onDecide,
    loadDetail,
    openDocument,
    onHrCancelCompOff,
}: Props) => {
    const approver = mode === 'APPROVER';
    const dispatch = useAppDispatch();
    const screens = Grid.useBreakpoint();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [detail, setDetail] = useState<LeaveRequestDetail | null>(null);
    const [failed, setFailed] = useState(false);
    const [modal, setModal] = useState<
        'EDIT' | 'CHANGE' | 'CANCEL' | 'RESUBMIT' | 'WITHDRAW' | 'HR_CANCEL' | null
    >(null);
    const [withdrawing, setWithdrawing] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [cancelError, setCancelError] = useState<string | null>(null);
    const [cancelling, setCancelling] = useState(false);

    const load = useCallback(async () => {
        if (!target) return;
        setFailed(false);
        try {
            const scope = { userType: role, userId: id };
            let request: Promise<LeaveRequestDetail>;
            if (loadDetail) request = loadDetail(target.kind, target.id);
            else if (approver) request = getApprovalRequest(scope, target.kind, target.id);
            else request = getMyRequest(scope, target.kind, target.id);
            setDetail(await request);
        } catch {
            setFailed(true);
        }
    }, [target, role, id, approver, loadDetail]);

    useEffect(() => {
        setDetail(null);
        setModal(null);
        load();
    }, [load]);

    const afterAction = () => {
        setModal(null);
        load();
        onChanged();
    };

    const withdraw = async () => {
        if (!detail) return;
        setWithdrawing(true);
        try {
            const scope = { userType: role, userId: id };
            if (detail.kind === 'LEAVE') await withdrawLeaveApi(scope, detail.id);
            else if (detail.kind === 'COMP_OFF') await withdrawCompOffApi(scope, detail.id);
            else await withdrawChangeApi(scope, detail.id);
            const what = {
                LEAVE: 'Leave request',
                CANCEL: 'Cancellation',
                CHANGE: 'Change',
                COMP_OFF: 'Comp off request',
            }[detail.requestKind];
            dispatch(showToast({ description: `${what} withdrawn`, variant: 'success' }));
            afterAction();
        } catch (error: any) {
            dispatch(
                showToast({
                    description: error?.response?.data?.message || 'Something went wrong.',
                    variant: 'error',
                })
            );
            setModal(null);
            load();
        } finally {
            setWithdrawing(false);
        }
    };

    const openHrCancel = () => {
        setCancelReason('');
        setCancelError(null);
        setModal('HR_CANCEL');
    };

    const hrCancel = async () => {
        if (!detail || !onHrCancelCompOff) return;
        const reason = cancelReason.trim();
        if (!reason) {
            setCancelError('Please give a reason. The employee sees it.');
            return;
        }
        setCancelling(true);
        try {
            const message = await onHrCancelCompOff(detail.id, reason);
            dispatch(showToast({ description: message, variant: 'success' }));
            afterAction();
        } catch (error: any) {
            setCancelError(error?.response?.data?.message || 'Something went wrong.');
        } finally {
            setCancelling(false);
        }
    };

    if (!target) return null;

    const isLeave = detail?.kind === 'LEAVE';
    const isCompOff = detail?.kind === 'COMP_OFF';
    const isUnpaid = !!detail?.isUnpaidLeave;
    const noun = {
        LEAVE: isUnpaid ? 'Loss of pay request' : 'Leave request',
        CANCEL: 'Cancellation',
        CHANGE: 'Change request',
        COMP_OFF: 'Comp off request',
    }[detail?.requestKind || 'LEAVE'];
    let title = 'Request';
    if (isCompOff) title = 'Comp off request';
    else if (detail?.requestKind === 'CANCEL') title = 'Leave cancellation';
    else if (detail?.requestKind === 'CHANGE') title = 'Leave change';
    else if (detail?.createdByHr) title = `${typeName(detail.typeOfLeave)} (added by HR)`;
    else if (detail) title = `${typeName(detail.typeOfLeave)} request`;
    // Leave HR added is taken leave, not a request: view only (no chain, no history, no buttons).
    const addedByHr = !!detail?.createdByHr;

    // The buttons the request's state allows (the prototype's rules).
    const actions: ReactNode[] = [];
    if (detail && approver) {
        if (detail.kind === 'COMP_OFF' && detail.hrCancel && onHrCancelCompOff) {
            actions.push(
                <Button key="hr-cancel" danger onClick={openHrCancel}>
                    Cancel comp off
                </Button>
            );
        }
        if (detail.canDecide && onDecide) {
            actions.push(
                <Button key="approve" type="primary" onClick={() => onDecide(detail, 'APPROVE')}>
                    Approve
                </Button>,
                <Button key="update" onClick={() => onDecide(detail, 'UPDATE')}>
                    Ask for update
                </Button>,
                <Button key="reject" onClick={() => onDecide(detail, 'REJECT')}>
                    Reject
                </Button>
            );
        }
    } else if (detail) {
        const pending = detail.status === 'PENDING' || detail.status === 'UPDATE_REQUESTED';
        if ((isLeave || isCompOff) && pending && !isUnpaid) {
            actions.push(
                <Button key="edit" type="primary" onClick={() => setModal('EDIT')}>
                    {detail.status === 'UPDATE_REQUESTED' ? 'Update and resubmit' : 'Edit request'}
                </Button>
            );
        }
        // A cancellation / change sent back by an approver: update and resubmit (prototype).
        if (detail.kind === 'CHANGE' && detail.status === 'UPDATE_REQUESTED') {
            actions.push(
                <Button key="resubmit" type="primary" onClick={() => setModal('RESUBMIT')}>
                    Update and resubmit
                </Button>
            );
        }
        if (pending)
            actions.push(
                <Button key="withdraw" onClick={() => setModal('WITHDRAW')}>
                    Withdraw
                </Button>
            );
        if (
            isLeave &&
            detail.status === 'APPROVED' &&
            !detail.openChangeRequest &&
            !detail.createdByHr
        ) {
            if (!isUnpaid && !detail.ended) {
                actions.push(
                    <Button key="change" type="primary" onClick={() => setModal('CHANGE')}>
                        Change leave
                    </Button>
                );
            }
            actions.push(
                <Button key="cancel" onClick={() => setModal('CANCEL')}>
                    {isUnpaid ? 'Cancel loss of pay' : 'Cancel leave'}
                </Button>
            );
        }
    }

    const openDoc = async (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', requestId: string) => {
        try {
            const blob = await (openDocument
                ? openDocument(kind, requestId)
                : getLeaveDocument({ userType: role, userId: id }, kind, requestId));
            openDocumentBlob(blob);
        } catch {
            dispatch(
                showToast({ description: 'The document couldn’t be opened.', variant: 'error' })
            );
        }
    };
    const docRow = (
        doc: { name: string } | null | undefined,
        kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF',
        requestId: string
    ) =>
        doc ? (
            <Row label="Document">
                <Link onClick={() => openDoc(kind, requestId)}>📎 {doc.name}</Link>
            </Row>
        ) : null;

    const renderDetails = (d: LeaveRequestDetail) => {
        if (d.kind === 'COMP_OFF') {
            const info = d.compOff;
            const worked = info?.holidayName || (info?.dayKind ? KIND_TEXT[info.dayKind] : '');
            return (
                <div>
                    <Row label="Day worked">{`${dayDate(day(d.start))}${worked ? ` · ${worked}` : ''}`}</Row>
                    <Row label="Check-in / out">
                        {info ? `${clockText(info.checkIn)} – ${clockText(info.checkOut)}` : '–'}
                    </Row>
                    <Row label="Hours">
                        {info
                            ? `${hoursText(info.hoursWorked)} of a ${hoursText(info.shiftHours)} shift`
                            : '–'}
                    </Row>
                    <Row label="Comp off">{daysText(d.days)}</Row>
                    <Row label="Use by">{info?.expiresOn ? dayDate(day(info.expiresOn)) : '–'}</Row>
                    <Row label="Worked on">{d.reason || '–'}</Row>
                </div>
            );
        }
        if (d.kind === 'LEAVE') {
            const isRange = day(d.start) !== day(d.end);
            return (
                <div>
                    <Row label="Leave type">{typeName(d.typeOfLeave)}</Row>
                    <Row label="Dates">{dates(d.start, d.end)}</Row>
                    <Row label="Day type">{dayTypeText(d.halfDaySelection, isRange)}</Row>
                    <Row label="Duration">{daysText(d.days)}</Row>
                    {d.eventDate && <Row label="Event date">{dayDate(day(d.eventDate))}</Row>}
                    {d.maternityChild && <Row label="Child">{CHILD_TEXT[d.maternityChild]}</Row>}
                    {d.isUnpaidLeave && (
                        <Row label="Pay">Unpaid: payroll treats these days as loss of pay</Row>
                    )}
                    <Row label="Reason">{d.reason || '–'}</Row>
                    {docRow(d.document, 'LEAVE', d.id)}
                </div>
            );
        }
        // An approver opens only the request sent to them.
        const leaveId = d.leave?.id;
        const leaveLink = !approver && leaveId && (
            <Link className="text-sm" onClick={() => onOpen({ kind: 'LEAVE', id: leaveId })}>
                View the leave
            </Link>
        );
        if (d.requestKind === 'CANCEL') {
            const whole = !d.leave || day(d.cancelFrom) <= day(d.leave.start);
            return (
                <Flex vertical gap={8}>
                    <div>
                        <Row label="Leave type">{typeName(d.leave?.typeOfLeave)}</Row>
                        <Row label="Leave">
                            {d.leave
                                ? `${dates(d.leave.start, d.leave.end)} · ${daysText(d.leave.days)}`
                                : '–'}
                        </Row>
                        <Row label="Cancelling">
                            {whole
                                ? 'Whole leave'
                                : dates(d.cancelFrom, d.cancelTo || d.leave?.end)}
                        </Row>
                        <Row label="Back to balance">{daysText(d.days)}</Row>
                        <Row label="Reason">{d.reason || '–'}</Row>
                    </div>
                    {leaveLink}
                </Flex>
            );
        }
        const change = d.change!;
        return (
            <Flex vertical gap={8}>
                <div>
                    <Row label="Leave type">{typeName(change.typeOfLeave)}</Row>
                    <Row label="Dates">{dates(change.start, change.end)}</Row>
                    <Row label="Day type">
                        {dayTypeText(
                            change.halfDaySelection,
                            day(change.start) !== day(change.end)
                        )}
                    </Row>
                    <Row label="Duration">{daysText(change.days)}</Row>
                    <Row label="Was">
                        {d.leave
                            ? `${typeName(d.leave.typeOfLeave)}, ${dates(d.leave.start, d.leave.end)} · ${daysText(d.leave.days)}`
                            : '–'}
                    </Row>
                    <Row label="Reason">{d.reason || '–'}</Row>
                    {docRow(change.document, 'CHANGE', d.id)}
                </div>
                {leaveLink}
            </Flex>
        );
    };

    return (
        <>
            <Drawer
                open
                title={title}
                width={screens.xs ? '100%' : DRAWER_WIDTH}
                onClose={onClose}
                // Close button at the top right, and the prototype's tighter padding (the app
                // theme's drawers are roomier).
                closable={false}
                extra={
                    <Button
                        type="text"
                        size="small"
                        icon={<CloseOutlined />}
                        aria-label="Close"
                        onClick={onClose}
                    />
                }
                styles={{
                    header: { padding: '16px 24px' },
                    body: { padding: '16px 24px' },
                    footer: { padding: '12px 24px' },
                }}
                destroyOnClose
                footer={
                    actions.length ? (
                        <div className="flex flex-row-reverse flex-wrap justify-start gap-2">
                            {actions}
                        </div>
                    ) : null
                }
            >
                {failed && (
                    <Alert
                        type="error"
                        message="This request couldn’t be loaded."
                        action={
                            <Button size="small" onClick={load}>
                                Try again
                            </Button>
                        }
                    />
                )}
                {!failed && !detail && <Skeleton active paragraph={{ rows: 8 }} />}
                {detail && (
                    <Flex vertical gap={20}>
                        <Flex align="center" gap={8} wrap>
                            <LeaveStatusTag
                                status={detail.status}
                                waitingFor={detail.waitingFor?.name || null}
                            />
                            <Text className="text-xs text-titleText">
                                {addedByHr ? 'Added by HR' : 'Sent'} {istDate(detail.createdAt)}
                            </Text>
                        </Flex>
                        {addedByHr && (
                            <Alert
                                type="info"
                                showIcon
                                message={
                                    approver
                                        ? 'Added by HR.'
                                        : 'Added by HR. Ask HR to change or cancel it.'
                                }
                            />
                        )}
                        {detail.updateRequest && (
                            <Alert
                                type="warning"
                                showIcon
                                message={`${detail.updateRequest.by} asked for an update`}
                                description={detail.updateRequest.comment || undefined}
                            />
                        )}
                        {!approver && detail.openChangeRequest && (
                            <Alert
                                type="info"
                                showIcon
                                message={`A ${detail.openChangeRequest.kind === 'CANCEL' ? 'cancellation' : 'change'} of this leave is waiting for ${detail.openChangeRequest.waitingFor?.name || 'approval'}.`}
                                description={
                                    <Flex vertical gap={4} align="start">
                                        <span>The leave stays as it is until it’s approved.</span>
                                        <Link
                                            onClick={() =>
                                                onOpen({
                                                    kind: 'CHANGE',
                                                    id: detail.openChangeRequest!.id,
                                                })
                                            }
                                        >
                                            View the request
                                        </Link>
                                    </Flex>
                                }
                            />
                        )}
                        {approver && detail.employee && (
                            <Section title="Employee">
                                <div>
                                    <Row label="Name">{detail.employee.name || '–'}</Row>
                                    {detail.employee.designation && (
                                        <Row label="Designation">{detail.employee.designation}</Row>
                                    )}
                                    {detail.balance && (
                                        <Row label="Balance">
                                            {balanceLine(detail.balance)?.text}
                                        </Row>
                                    )}
                                </div>
                            </Section>
                        )}
                        <Section title="Details">{renderDetails(detail)}</Section>
                        {!addedByHr && (
                            <Section title="Approval chain">
                                <div className="pt-2">
                                    <ApprovalChain detail={detail} />
                                </div>
                            </Section>
                        )}
                        {!addedByHr && (
                            <Section title="History">
                                <ul className="m-0 list-none p-0">
                                    {detail.history.map(entry => (
                                        <li
                                            key={`${entry.action}:${entry.at}`}
                                            className="flex flex-col border-0 border-b border-solid border-borderGray py-2 last:border-b-0"
                                        >
                                            <Text className="text-sm text-valueText">
                                                {historyText(entry, noun)}
                                            </Text>
                                            <Text className="text-xs text-titleText">
                                                {istDateTime(entry.at)}
                                            </Text>
                                            {entry.comment &&
                                                [
                                                    'APPROVED',
                                                    'REJECTED',
                                                    'UPDATE_REQUESTED',
                                                ].includes(entry.action) && (
                                                    <Text className="mt-0.5 text-xs text-valueText">
                                                        “{entry.comment}”
                                                    </Text>
                                                )}
                                        </li>
                                    ))}
                                    {!detail.history.length && (
                                        <li className="py-2">
                                            <Text className="text-sm text-valueText">
                                                {noun} sent
                                            </Text>
                                        </li>
                                    )}
                                </ul>
                            </Section>
                        )}
                    </Flex>
                )}
            </Drawer>

            {detail && isCompOff && modal === 'EDIT' && (
                <CompOffRequestModal
                    open
                    editing={detail}
                    expiryDays={overview?.compOff?.expiryDays ?? 0}
                    onClose={() => setModal(null)}
                    onSent={afterAction}
                />
            )}
            {detail && !isCompOff && overview && (modal === 'EDIT' || modal === 'CHANGE') && (
                <LeaveRequestModal
                    open
                    mode={modal}
                    overview={overview}
                    existing={detail}
                    onClose={() => setModal(null)}
                    onSent={afterAction}
                    onSwitchToLop={() => setModal(null)}
                />
            )}
            {detail && modal === 'CANCEL' && (
                <CancelLeaveModal
                    leave={detail}
                    onClose={() => setModal(null)}
                    onSent={afterAction}
                />
            )}
            {detail && modal === 'RESUBMIT' && detail.requestKind === 'CANCEL' && (
                <CancelLeaveModal
                    leave={detail}
                    resubmit
                    onClose={() => setModal(null)}
                    onSent={afterAction}
                />
            )}
            {detail && overview && modal === 'RESUBMIT' && detail.requestKind === 'CHANGE' && (
                <LeaveRequestModal
                    open
                    mode="CHANGE"
                    overview={overview}
                    changeRequest={detail}
                    onClose={() => setModal(null)}
                    onSent={afterAction}
                    onSwitchToLop={() => setModal(null)}
                />
            )}
            {detail?.hrCancel && (
                <Modal
                    open={modal === 'HR_CANCEL'}
                    width={480}
                    title="Cancel this comp off?"
                    okText="Cancel comp off"
                    cancelText="Keep it"
                    okButtonProps={{
                        danger: true,
                        loading: cancelling,
                        disabled: !detail.hrCancel.allowed,
                    }}
                    onOk={hrCancel}
                    onCancel={() => setModal(null)}
                    destroyOnClose
                    maskClosable={false}
                >
                    <Flex vertical gap={10}>
                        <Text>
                            <span className="font-medium">{detail.employee?.name}</span>
                            {` · worked ${dayDate(day(detail.start))} · ${daysText(detail.days)}`}
                        </Text>
                        {detail.hrCancel.allowed ? (
                            <Text type="secondary" className="text-sm">
                                {`${daysText(detail.days)} ${detail.days === 1 ? 'comes' : 'come'} off the comp off balance. The employee can claim this day again.`}
                            </Text>
                        ) : (
                            <Alert type="warning" showIcon message={detail.hrCancel.problem} />
                        )}
                        <Input.TextArea
                            rows={3}
                            maxLength={500}
                            value={cancelReason}
                            disabled={!detail.hrCancel.allowed}
                            placeholder="Reason (the employee sees it)"
                            aria-label="Reason"
                            status={cancelError && !cancelReason.trim() ? 'error' : undefined}
                            onChange={event => {
                                setCancelReason(event.target.value);
                                setCancelError(null);
                            }}
                        />
                        {cancelError && (
                            <Text type="danger" className="text-sm">
                                {cancelError}
                            </Text>
                        )}
                    </Flex>
                </Modal>
            )}
            <ConfirmationModal
                isOpen={modal === 'WITHDRAW'}
                handleCancel={() => setModal(null)}
                title="Withdraw this request?"
                description="It will be removed from your approvers’ list. You can apply again later."
                handleSubmit={withdraw}
                isLoading={withdrawing}
                okText="Withdraw"
            />
        </>
    );
};

export default LeaveRequestDrawer;
