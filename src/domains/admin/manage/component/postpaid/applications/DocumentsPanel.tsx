import { useMemo } from 'react';

import { Flex, Progress, Typography } from 'antd';

import { StatusTag } from '@components/molecular/statusTag';

import DocumentSlotRow from './DocumentSlotRow';
import ReviewCard from './ReviewCard';
import {
    AdminApplicationDocument,
    PostpaidApplicationDetail,
} from '../../../types/postpaid/applications';
import {
    documentSlotsOf,
    documentSummaryOf,
    plural,
} from '../../../utils/postpaid/applicationReview';

const { Text } = Typography;

type DocumentsPanelProps = {
    detail: PostpaidApplicationDetail;
    canReview: boolean;
    isBusy: boolean;
    openingId: string | null;
    onView: (document: AdminApplicationDocument) => void;
    onVerify: (document: AdminApplicationDocument) => void;
    onReject: (document: AdminApplicationDocument) => void;
};

const DocumentsPanel = ({
    detail,
    canReview,
    isBusy,
    openingId,
    onView,
    onVerify,
    onReject,
}: DocumentsPanelProps) => {
    const slots = useMemo(
        () => documentSlotsOf(detail.form.requiredDocuments, detail.documents),
        [detail.form.requiredDocuments, detail.documents]
    );
    const summary = useMemo(() => documentSummaryOf(slots), [slots]);
    const openRequests = useMemo(
        () => detail.requests.filter(request => request.status === 'requested'),
        [detail.requests]
    );
    const percent = summary.required ? Math.round((summary.verified / summary.required) * 100) : 0;

    return (
        <ReviewCard
            title="Documents"
            extra={<StatusTag tone="muted" dot={false} label={plural(slots.length, 'slot')} />}
        >
            <Flex vertical gap={6}>
                <Flex justify="space-between" align="center" gap={12} wrap>
                    <Text className="text-sm text-textBody">
                        {summary.verified} of {summary.required} required documents verified
                    </Text>
                    {summary.toCheck > 0 && (
                        <Text className="text-sm font-medium text-statusWarningText">
                            {summary.toCheck} to check
                        </Text>
                    )}
                </Flex>
                <Progress percent={percent} showInfo={false} size="small" status="success" />
            </Flex>
            <Flex vertical>
                {slots.map(slot => (
                    <DocumentSlotRow
                        key={slot.definition.documentType}
                        slot={slot}
                        request={openRequests.find(
                            request => request.documentType === slot.definition.documentType
                        )}
                        canReview={canReview}
                        isBusy={isBusy}
                        openingId={openingId}
                        onView={onView}
                        onVerify={onVerify}
                        onReject={onReject}
                    />
                ))}
            </Flex>
            {canReview && (
                <Text className="text-xs text-muted">
                    Rejecting a file only marks it. To get a new file, use Request documents.
                </Text>
            )}
        </ReviewCard>
    );
};

export default DocumentsPanel;
