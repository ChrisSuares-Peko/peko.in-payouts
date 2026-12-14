import { Alert, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { paths } from '@routes/paths';
import { formatShortDateTime } from '@utils/dateFormat';

export type PendingChangeKind = 'settings' | 'account' | 'engine' | 'form' | 'application';

const WHAT: Record<PendingChangeKind, string> = {
    settings: 'Settings change',
    account: 'Limit change',
    engine: 'Publish request',
    form: 'Publish request',
    application: 'New account limit',
};

const LOCK: Record<PendingChangeKind, string> = {
    settings: 'Settings lock until it’s decided.',
    account: 'You can change the limit again once another admin decides.',
    engine: 'The draft locks until it’s decided.',
    form: 'The draft locks until it’s decided.',
    application: 'The decision is with another admin.',
};

type PendingChangeDetails = {
    kind: PendingChangeKind;
    summary?: string | null;
    requestedBy?: string | null;
    requestedByName?: string | null;
    requestedAt?: string | null;
    isMine?: boolean;
};

type PendingChangeBannerProps = PendingChangeDetails & {
    approvalId: string;
};

export const pendingChangeTitle = (kind: PendingChangeKind, approvalId: string) =>
    `${WHAT[kind]} #${approvalId} is waiting for approval`;

const senderOf = ({ requestedBy, requestedByName, isMine }: PendingChangeDetails) => {
    if (isMine) return 'you';
    if (requestedByName?.trim()) return requestedByName.trim();
    if (requestedBy) return requestedBy;
    return 'another admin';
};

export const pendingChangeText = (details: PendingChangeDetails) => {
    const { kind, summary, requestedAt } = details;
    const sender = senderOf(details);
    const sentBy = requestedAt ? `sent by ${sender} on ${formatShortDateTime(requestedAt)}` : null;
    const lead = [summary?.trim(), sentBy].filter(Boolean).join(', ');
    if (!lead) return LOCK[kind];
    return `${lead.charAt(0).toUpperCase()}${lead.slice(1)}. ${LOCK[kind]}`;
};

const PendingChangeBanner = ({ approvalId, ...details }: PendingChangeBannerProps) => (
    <Alert
        type="warning"
        showIcon
        className="rounded-xl"
        message={pendingChangeTitle(details.kind, approvalId)}
        description={
            <Typography.Text className="text-sm text-textBody">
                {pendingChangeText(details)}
            </Typography.Text>
        }
        action={
            <Link
                to={`${paths.systemUser.postpaid}/${paths.postpaidAdmin.approvals}`}
                className="whitespace-nowrap text-sm font-medium text-brandColor"
            >
                View in approvals
            </Link>
        }
    />
);

export default PendingChangeBanner;
