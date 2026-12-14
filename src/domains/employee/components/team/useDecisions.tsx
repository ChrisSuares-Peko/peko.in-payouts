import React, { useState } from 'react';

import { Button, Flex, Input, Modal, Typography } from 'antd';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { DECISION_META, firstName, requestNoun, requestTitle } from './teamText';
import { decideApprovalsApi } from '../../api/leaves';
import { ApprovalRow, DecisionAction, DecisionResult } from '../../types';
import { daysText } from '../leave/leaveText';

const { Text } = Typography;

// ESS → My team: approve / reject / ask for update, as in the prototype. Every decision opens
// a short popup (comment optional to approve, required to reject or ask for an update).
// Approving when the balance is short first opens "Not enough leave" (Approve anyway / Ask
// for update) — also when the server finds it short at the last moment (409).

type Short = { typeName: string; available: number; days: number; shortBy: number };

// "Approve selected" popup: the first few requests by name, then "+N more".
const BULK_NAMES_SHOWN = 5;
type Pending = { row: ApprovalRow; action: DecisionAction; confirmShort: boolean };

const shortOf = (row: ApprovalRow): Short | null =>
    row.balance?.short
        ? {
              typeName: row.balance.typeName || 'leave',
              available: Math.max(0, row.balance.availableNow ?? 0),
              days: row.days,
              shortBy: row.balance.shortBy ?? 0,
          }
        : null;

const errorMessage = (error: any) =>
    error?.response?.data?.message || 'Something went wrong. Please try again.';

export type DecideBody = {
    items: { kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF'; id: string }[];
    action: DecisionAction;
    comment?: string;
    confirmShort?: boolean;
};
export type DecideFn = (body: DecideBody) => Promise<{ results: DecisionResult[] }>;

/**
 * onDone: reload after a decision. decide: where decisions go — the ESS approver endpoint by
 * default; Payroll → Leave → Requests passes the Admin / HR one.
 */
export const useDecisions = (onDone: () => void, decide?: DecideFn) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const send: DecideFn =
        decide || (body => decideApprovalsApi({ userType: role, userId: id }, body));
    const [pending, setPending] = useState<Pending | null>(null);
    const [short, setShort] = useState<{ row: ApprovalRow; short: Short } | null>(null);
    const [comment, setComment] = useState('');
    const [commentError, setCommentError] = useState(false);
    const [busy, setBusy] = useState(false);
    const [bulkBusy, setBulkBusy] = useState(false);
    // "Approve selected" asks first, like a single Approve: decisions can't be undone.
    const [bulkPending, setBulkPending] = useState<ApprovalRow[] | null>(null);

    const open = (row: ApprovalRow, action: DecisionAction, confirmShort = false) => {
        setPending({ row, action, confirmShort });
        setComment('');
        setCommentError(false);
    };

    /** Start a decision from a card, the calendar panel or the drawer. */
    const start = (row: ApprovalRow, action: DecisionAction) => {
        const isShort = action === 'APPROVE' ? shortOf(row) : null;
        if (isShort) setShort({ row, short: isShort });
        else open(row, action);
    };

    const confirm = async () => {
        if (!pending) return;
        const text = comment.trim();
        if (pending.action !== 'APPROVE' && !text) {
            setCommentError(true);
            return;
        }
        setBusy(true);
        try {
            await send({
                items: [{ kind: pending.row.kind, id: pending.row.id }],
                action: pending.action,
                comment: text || undefined,
                confirmShort: pending.confirmShort,
            });
            const done = {
                APPROVE: 'Request approved',
                REJECT: 'Request rejected',
                UPDATE: `Sent back to ${firstName(pending.row.employee?.name)} to update`,
            }[pending.action];
            dispatch(showToast({ description: done, variant: 'success' }));
            setPending(null);
            onDone();
        } catch (error: any) {
            const data = error?.response?.data?.data;
            if (error?.response?.status === 409 && data?.needsConfirmation && data.short) {
                // The balance changed since the list loaded: confirm the loss of pay first.
                setShort({
                    row: pending.row,
                    short: {
                        typeName: data.short.typeName,
                        available: Math.max(0, data.short.available),
                        days: data.short.days,
                        shortBy: data.short.shortBy,
                    },
                });
                setPending(null);
            } else {
                dispatch(showToast({ description: errorMessage(error), variant: 'error' }));
                // Changed by someone else / no longer waiting: show the latest.
                if (error?.response?.status === 409 || error?.response?.status === 403) {
                    setPending(null);
                    onDone();
                }
            }
        } finally {
            setBusy(false);
        }
    };

    /** "Approve selected": confirm first. */
    const approveMany = (rows: ApprovalRow[]) => {
        if (rows.length) setBulkPending(rows);
    };

    /** Approve several at once; ones short of balance are left for one-by-one confirmation. */
    const confirmMany = async () => {
        const rows = bulkPending || [];
        if (!rows.length) return;
        setBulkBusy(true);
        try {
            const { results } = await send({
                items: rows.map(row => ({ kind: row.kind, id: row.id })),
                action: 'APPROVE',
            });
            const approved = results.filter(result => result.ok).length;
            const shortCount = results.filter(
                result => result.outcome === 'NEEDS_CONFIRMATION'
            ).length;
            const failed = results.filter(
                result => !result.ok && result.outcome !== 'NEEDS_CONFIRMATION'
            );
            const notes = [
                shortCount
                    ? `${shortCount} not approved: not enough leave, approve ${shortCount === 1 ? 'it' : 'them'} one by one`
                    : '',
                failed.length
                    ? `${failed.length} couldn’t be approved: ${failed[0].message || 'changed by someone else'}`
                    : '',
            ].filter(Boolean);
            dispatch(
                showToast({
                    description: `${approved} request${approved === 1 ? '' : 's'} approved${notes.length ? `. ${notes.join('. ')}` : ''}`,
                    variant: notes.length ? 'warning' : 'success',
                })
            );
        } catch (error) {
            dispatch(showToast({ description: errorMessage(error), variant: 'error' }));
        } finally {
            setBulkBusy(false);
            setBulkPending(null);
            onDone();
        }
    };

    const meta = DECISION_META[pending?.action ?? 'APPROVE'];
    const modals = (
        <>
            <Modal
                open={!!pending}
                width={520}
                title={
                    pending
                        ? meta.title(
                              requestNoun(pending.row),
                              firstName(pending.row.employee?.name)
                          )
                        : ''
                }
                okText={meta.ok}
                okButtonProps={{ danger: pending?.action === 'REJECT', loading: busy }}
                onOk={confirm}
                onCancel={() => setPending(null)}
                destroyOnClose
            >
                {pending && (
                    <Flex vertical gap={10}>
                        <Text>
                            <span className="font-medium">{pending.row.employee?.name}</span> ·{' '}
                            {requestTitle(pending.row)}
                        </Text>
                        <Input.TextArea
                            rows={3}
                            maxLength={500}
                            value={comment}
                            aria-label={meta.placeholder}
                            placeholder={meta.placeholder}
                            status={commentError ? 'error' : undefined}
                            onChange={event => {
                                setComment(event.target.value);
                                if (event.target.value.trim()) setCommentError(false);
                            }}
                        />
                        {commentError && (
                            <Text type="danger" className="text-sm">
                                {meta.error}
                            </Text>
                        )}
                        <Text type="secondary" className="text-xs">
                            {meta.note}
                        </Text>
                    </Flex>
                )}
            </Modal>
            <Modal
                open={!!bulkPending}
                width={520}
                title={`Approve ${bulkPending?.length ?? 0} ${bulkPending?.length === 1 ? 'request' : 'requests'}?`}
                okText="Approve"
                okButtonProps={{ loading: bulkBusy }}
                onOk={confirmMany}
                onCancel={() => {
                    if (!bulkBusy) setBulkPending(null);
                }}
                destroyOnClose
            >
                {bulkPending && (
                    <Flex vertical gap={10}>
                        <Flex vertical gap={4}>
                            {bulkPending.slice(0, BULK_NAMES_SHOWN).map(row => (
                                <Text key={`${row.kind}:${row.id}`}>
                                    <span className="font-medium">{row.employee?.name}</span> ·{' '}
                                    {requestTitle(row)}
                                </Text>
                            ))}
                            {bulkPending.length > BULK_NAMES_SHOWN && (
                                <Text type="secondary">{`+${bulkPending.length - BULK_NAMES_SHOWN} more`}</Text>
                            )}
                        </Flex>
                        <Text type="secondary" className="text-xs">
                            Any request short of leave balance is left for you to approve one by
                            one. {DECISION_META.APPROVE.note}
                        </Text>
                    </Flex>
                )}
            </Modal>
            <Modal
                open={!!short}
                width={520}
                title="Not enough leave"
                onCancel={() => setShort(null)}
                destroyOnClose
                footer={[
                    <Button
                        key="ask"
                        onClick={() => {
                            if (short) open(short.row, 'UPDATE');
                            setShort(null);
                        }}
                    >
                        Ask for update
                    </Button>,
                    <Button
                        key="approve"
                        type="primary"
                        onClick={() => {
                            if (short) open(short.row, 'APPROVE', true);
                            setShort(null);
                        }}
                    >
                        Approve anyway
                    </Button>,
                ]}
            >
                {short && (
                    <Flex vertical gap={8}>
                        <Text>
                            {firstName(short.row.employee?.name)} has only{' '}
                            <b className="font-medium">{daysText(short.short.available)}</b> of{' '}
                            {short.short.typeName} available. This request is{' '}
                            {daysText(short.short.days)}, so approving it makes{' '}
                            <b className="font-medium">{daysText(short.short.shortBy)}</b> loss of
                            pay.
                        </Text>
                        <Text type="secondary" className="text-xs">
                            The balance may have changed since the request was raised (other leave
                            approved, or late check-in deductions).
                        </Text>
                    </Flex>
                )}
            </Modal>
        </>
    );

    return { start, approveMany, bulkBusy, modals };
};
