import { MouseEvent } from 'react';

import { Button, Flex, Progress, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { GenericColumns } from '@components/atomic/GenericTable';
import { StatusTag } from '@components/molecular/statusTag';
import { formatShortDate, formatWaiting } from '@utils/dateFormat';

import { applicationDetailPath, applicationStatusMeta } from './statusMeta';
import {
    ApplicationAssessmentSummary,
    ApplicationCorporate,
    ApplicationDocumentsSummary,
    PostpaidApplicationRow,
    PostpaidApplicationStatus,
} from '../../../types/postpaid/applications';
import { corporateAccountNumber, corporateLabel } from '../../../utils/postpaid/corporate';
import { formatMoney } from '../../../utils/postpaid/money';
import { DECISION_META } from '../../../utils/postpaid/ruleEngineForm';
import AdminName from '../common/AdminName';

const { Text } = Typography;

type ColumnOptions = {
    sessionUsername: string;
    isBusy: boolean;
    onOpen: (row: PostpaidApplicationRow) => void;
    onStartReview: (row: PostpaidApplicationRow) => void;
};

const stop = (event: MouseEvent) => event.stopPropagation();

const waitingNote = (row: PostpaidApplicationRow) => {
    if (!row.waitingSince) return null;
    const date = formatShortDate(row.waitingSince);
    if (row.pendingApprovalId) return `sent ${date}`;
    if (row.status === 'infoRequested') return `asked ${date}`;
    return `since ${date}`;
};

const buildApplicationColumns = ({
    sessionUsername,
    isBusy,
    onOpen,
    onStartReview,
}: ColumnOptions): GenericColumns<PostpaidApplicationRow> => [
    {
        title: 'Corporate',
        dataIndex: 'corporate',
        key: 'corporate',
        width: 260,
        neverFold: true,
        render: (corporate: ApplicationCorporate | null, row: PostpaidApplicationRow) => (
            <Flex vertical gap={0} className="min-w-0">
                <Link
                    to={applicationDetailPath(row.id)}
                    onClick={stop}
                    className="truncate text-sm font-medium text-textHeadings hover:text-brandColor"
                >
                    {corporateLabel(corporate, row.corporateId)}
                </Link>
                <Text className="text-xs text-textBody">
                    {[row.reference, corporateAccountNumber(corporate), corporate?.email]
                        .filter(Boolean)
                        .join(' · ')}
                </Text>
            </Flex>
        ),
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 170,
        render: (status: PostpaidApplicationStatus, row: PostpaidApplicationRow) => {
            const meta = applicationStatusMeta(status, row.pendingApprovalId);
            return <StatusTag tone={meta.tone} label={meta.label} />;
        },
    },
    {
        title: 'Score',
        dataIndex: 'latestAssessment',
        key: 'score',
        width: 110,
        render: (assessment: ApplicationAssessmentSummary | null) =>
            assessment ? (
                <Flex vertical gap={0}>
                    <Text className="text-base font-semibold text-textHeadings">
                        {assessment.score}
                    </Text>
                    <Text className="text-xs text-textBody">{assessment.tier}</Text>
                </Flex>
            ) : (
                <Text className="text-sm text-muted">–</Text>
            ),
    },
    {
        title: 'Suggested limit',
        dataIndex: 'latestAssessment',
        key: 'suggestedLimit',
        width: 190,
        align: 'right',
        render: (assessment: ApplicationAssessmentSummary | null) =>
            assessment ? (
                <Flex vertical gap={4} align="end">
                    <Text className="text-sm font-medium text-textHeadings">
                        {formatMoney(assessment.suggestedLimit)}
                    </Text>
                    <StatusTag
                        tone={DECISION_META[assessment.decision].tone}
                        label={DECISION_META[assessment.decision].label}
                    />
                </Flex>
            ) : (
                <Text className="text-sm text-muted">–</Text>
            ),
    },
    {
        title: 'Documents',
        dataIndex: 'documents',
        key: 'documents',
        width: 190,
        render: (documents: ApplicationDocumentsSummary, row: PostpaidApplicationRow) => (
            <Flex vertical gap={2}>
                <Text className="text-sm text-textBody">
                    {documents.verified} of {documents.required} verified
                    {row.openRequests > 0 && ` · ${row.openRequests} requested`}
                </Text>
                <Progress
                    percent={
                        documents.required
                            ? Math.round((documents.verified / documents.required) * 100)
                            : 0
                    }
                    showInfo={false}
                    size="small"
                    status="success"
                />
            </Flex>
        ),
    },
    {
        title: 'Waiting',
        dataIndex: 'waitingSince',
        key: 'waiting',
        width: 150,
        render: (waitingSince: string | null, row: PostpaidApplicationRow) =>
            waitingSince ? (
                <Flex vertical gap={0}>
                    <Text className="text-sm font-medium text-textHeadings">
                        {formatWaiting(waitingSince)}
                    </Text>
                    <Text className="text-xs text-textBody">{waitingNote(row)}</Text>
                </Flex>
            ) : (
                <Text className="text-sm text-muted">–</Text>
            ),
    },
    {
        title: 'Reviewer',
        dataIndex: 'reviewedBy',
        key: 'reviewedBy',
        width: 170,
        render: (reviewedBy: string | null, row: PostpaidApplicationRow) => (
            <AdminName username={reviewedBy} name={row.reviewerName} emptyLabel="Not started" />
        ),
    },
    {
        title: 'Action',
        dataIndex: 'id',
        key: 'action',
        width: 130,
        neverFold: true,
        render: (_: string, row: PostpaidApplicationRow) => {
            if (row.status === 'submitted') {
                return (
                    <Button
                        size="small"
                        type="primary"
                        disabled={isBusy}
                        onClick={event => {
                            stop(event);
                            onStartReview(row);
                        }}
                    >
                        Start review
                    </Button>
                );
            }
            const mine =
                row.status === 'inReview' &&
                !row.pendingApprovalId &&
                String(row.reviewedBy) === String(sessionUsername);
            return (
                <Button
                    size="small"
                    type={mine ? 'primary' : 'default'}
                    onClick={event => {
                        stop(event);
                        onOpen(row);
                    }}
                >
                    {mine ? 'Continue' : 'Open'}
                </Button>
            );
        },
    },
];

export default buildApplicationColumns;
