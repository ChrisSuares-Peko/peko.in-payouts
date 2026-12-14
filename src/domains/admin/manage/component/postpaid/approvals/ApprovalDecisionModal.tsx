import { useEffect, useState } from 'react';

import { Alert, Button, Flex, Input, Modal, Typography } from 'antd';

import { MODAL_BODY_STYLES } from '@components/molecular/postpaidUi';
import { StatusTag } from '@components/molecular/statusTag';
import { formatShortDateTime } from '@utils/dateFormat';

import ApprovalPayload from './ApprovalPayload';
import { ApprovalTypeTile } from './approvalTypeIcons';
import { APPROVAL_COMMENTS_MAX, APPROVAL_STATUS_META, APPROVAL_TYPE_META } from './statusMeta';
import WhatThisChanges from './WhatThisChanges';
import useApprovalDecision from '../../../hooks/postpaid/useApprovalDecision';
import { ApprovalDecision, PostpaidApprovalRow } from '../../../types/postpaid/approvals';
import { PostpaidSettings } from '../../../types/postpaid/settings';
import AdminName, { adminLabel } from '../common/AdminName';

const { Text } = Typography;

type ApprovalDecisionModalProps = {
    row: PostpaidApprovalRow | null;
    sessionUsername: string;
    settings?: PostpaidSettings | null;
    onClose: () => void;
    onDecided: () => void;
};

const DECIDED_ALERT: Record<string, { type: 'success' | 'warning' | 'info'; label: string }> = {
    approved: { type: 'success', label: 'Approved' },
    rejected: { type: 'warning', label: 'Rejected' },
    cancelled: { type: 'info', label: 'Cancelled' },
};

const ApprovalDecisionModal = ({
    row,
    sessionUsername,
    settings,
    onClose,
    onDecided,
}: ApprovalDecisionModalProps) => {
    const [comments, setComments] = useState('');
    const { decide, cancel, isDeciding } = useApprovalDecision({ onDecided });

    useEffect(() => {
        if (row) setComments('');
    }, [row]);

    const isOwn = row ? String(row.requestedBy) === String(sessionUsername) : false;
    const canDecide = row?.status === 'pending' && !isOwn;
    const canCancel = row?.status === 'pending' && isOwn;
    const requester = row
        ? adminLabel(row.requestedBy, row.requestedByName, sessionUsername)
        : null;

    const handleDecide = async (decision: ApprovalDecision) => {
        if (!row) return;
        const done = await decide(row.id, decision, comments.trim() || undefined);
        if (done) onClose();
    };

    const handleCancel = async () => {
        if (!row) return;
        if (await cancel(row.id)) onClose();
    };

    const footer = canDecide ? (
        <Flex justify="end" gap={8}>
            <Button onClick={onClose} disabled={isDeciding}>
                Cancel
            </Button>
            <Button danger onClick={() => handleDecide('reject')} loading={isDeciding}>
                Reject
            </Button>
            <Button type="primary" onClick={() => handleDecide('approve')} loading={isDeciding}>
                Approve and apply
            </Button>
        </Flex>
    ) : (
        <Flex justify="end" gap={8}>
            <Button onClick={onClose} disabled={isDeciding}>
                Close
            </Button>
            {canCancel && (
                <Button danger onClick={handleCancel} loading={isDeciding}>
                    Cancel request
                </Button>
            )}
        </Flex>
    );

    const status = row ? APPROVAL_STATUS_META[row.status] : null;
    const decided = row && row.status !== 'pending' ? DECIDED_ALERT[row.status] : null;

    return (
        <Modal
            styles={MODAL_BODY_STYLES}
            open={row !== null}
            onCancel={onClose}
            footer={footer}
            centered
            width={720}
            destroyOnHidden
            title={
                row && (
                    <Flex align="center" gap={12}>
                        <ApprovalTypeTile type={row.type} />
                        <Text className="text-base font-semibold text-textHeadings">
                            {APPROVAL_TYPE_META[row.type]?.label ?? row.type} #{row.id}
                        </Text>
                        {status && <StatusTag tone={status.tone} label={status.label} />}
                    </Flex>
                )
            }
        >
            {row && (
                <Flex vertical gap={16} className="pt-2">
                    <Flex align="center" gap={4} wrap>
                        <AdminName username={row.requestedBy} name={row.requestedByName} />
                        <Text className="text-sm text-textBody">
                            sent this on {formatShortDateTime(row.createdAt)}.
                        </Text>
                    </Flex>
                    {canCancel && (
                        <Alert
                            type="info"
                            showIcon
                            className="rounded-xl"
                            message="Waiting for another admin. You can’t decide your own change."
                        />
                    )}
                    {decided && (
                        <Alert
                            type={decided.type}
                            showIcon
                            className="rounded-xl"
                            message={
                                <Flex align="center" gap={4} wrap>
                                    <Text className="text-sm font-medium">{decided.label} by</Text>
                                    {row.status === 'cancelled' ? (
                                        <AdminName
                                            username={row.requestedBy}
                                            name={row.requestedByName}
                                            avatar={false}
                                        />
                                    ) : (
                                        <AdminName
                                            username={row.approvedBy}
                                            name={row.approvedByName}
                                            avatar={false}
                                        />
                                    )}
                                    {row.decidedAt && (
                                        <Text className="text-sm font-medium">
                                            on {formatShortDateTime(row.decidedAt)}
                                        </Text>
                                    )}
                                </Flex>
                            }
                            description={row.comments || 'No comments were left.'}
                        />
                    )}
                    <ApprovalPayload row={row} settings={settings} />
                    <WhatThisChanges row={row} settings={settings} />
                    {canDecide && (
                        <Flex vertical gap={6}>
                            <Text className="text-sm text-textBody">Comment</Text>
                            <Input.TextArea
                                rows={3}
                                maxLength={APPROVAL_COMMENTS_MAX}
                                showCount
                                value={comments}
                                placeholder={`Optional. ${requester} sees it with your decision.`}
                                onChange={event => setComments(event.target.value)}
                            />
                        </Flex>
                    )}
                </Flex>
            )}
        </Modal>
    );
};

export default ApprovalDecisionModal;
