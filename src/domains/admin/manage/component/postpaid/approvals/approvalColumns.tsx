import { Button, Flex, Typography } from 'antd';

import { GenericColumns } from '@components/atomic/GenericTable';
import { StatusTag } from '@components/molecular/statusTag';
import { formatShortDateTime, formatWaiting } from '@utils/dateFormat';

import { ApprovalTypeTile, approvalTitle } from './approvalTypeIcons';
import { APPROVAL_STATUS_META } from './statusMeta';
import { PostpaidApprovalRow, PostpaidApprovalStatus } from '../../../types/postpaid/approvals';
import { PostpaidSettings } from '../../../types/postpaid/settings';
import { summarizeApproval } from '../../../utils/postpaid/approvalSummary';
import AdminName from '../common/AdminName';

const { Text } = Typography;

type ColumnOptions = {
    sessionUsername: string;
    settings?: PostpaidSettings | null;
    onReview: (row: PostpaidApprovalRow) => void;
};

const buildApprovalColumns = ({
    sessionUsername,
    settings,
    onReview,
}: ColumnOptions): GenericColumns<PostpaidApprovalRow> => [
    {
        title: 'Change',
        dataIndex: 'id',
        key: 'change',
        width: 360,
        neverFold: true,
        render: (_: string, row: PostpaidApprovalRow) => {
            const summary = summarizeApproval(row, { settings });
            return (
                <Flex align="center" gap={12} className="min-w-0">
                    <ApprovalTypeTile type={row.type} />
                    <Flex vertical gap={2} className="min-w-0">
                        <Text className="text-sm font-medium text-textHeadings">
                            {approvalTitle(row)}
                        </Text>
                        <Text ellipsis={{ tooltip: summary }} className="text-xs text-textBody">
                            {summary}
                        </Text>
                    </Flex>
                </Flex>
            );
        },
    },
    {
        title: 'Requested by',
        dataIndex: 'requestedBy',
        key: 'requestedBy',
        width: 170,
        render: (requestedBy: string, row: PostpaidApprovalRow) => (
            <AdminName username={requestedBy} name={row.requestedByName} />
        ),
    },
    {
        title: 'Waiting',
        dataIndex: 'createdAt',
        key: 'waiting',
        width: 170,
        render: (createdAt: string, row: PostpaidApprovalRow) => (
            <Flex vertical gap={0}>
                <Text className="text-sm font-medium text-textHeadings">
                    {row.status === 'pending'
                        ? formatWaiting(createdAt)
                        : formatWaiting(
                              createdAt,
                              row.decidedAt ? new Date(row.decidedAt) : undefined
                          )}
                </Text>
                <Text className="text-xs text-textBody">{formatShortDateTime(createdAt)}</Text>
            </Flex>
        ),
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 140,
        render: (status: PostpaidApprovalStatus) => {
            const meta = APPROVAL_STATUS_META[status] ?? APPROVAL_STATUS_META.pending;
            return <StatusTag tone={meta.tone} label={meta.label} />;
        },
    },
    {
        title: 'Action',
        dataIndex: 'status',
        key: 'action',
        width: 120,
        neverFold: true,
        render: (status: PostpaidApprovalStatus, row: PostpaidApprovalRow) => {
            const canDecide =
                status === 'pending' && String(row.requestedBy) !== String(sessionUsername);
            return (
                <Button
                    size="small"
                    type={canDecide ? 'primary' : 'default'}
                    onClick={() => onReview(row)}
                >
                    {canDecide ? 'Review' : 'View'}
                </Button>
            );
        },
    },
];

export default buildApprovalColumns;
