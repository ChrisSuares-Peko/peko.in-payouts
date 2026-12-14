import { useCallback, useState } from 'react';

import { FileTextOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Result, Row, Skeleton, Steps, Typography } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';

import { StatusTag } from '@components/molecular/statusTag';
import { useAppSelector } from '@src/hooks/store';
import { formatShortDateTime } from '@utils/dateFormat';

import ActivityPanel from './ActivityPanel';
import AnswersPanel from './AnswersPanel';
import { DecisionAction, approvalGateOf } from './approvalGate';
import AssessmentPanel from './AssessmentPanel';
import DecisionPanel from './DecisionPanel';
import DocumentsPanel from './DocumentsPanel';
import ReviewActions from './ReviewActions';
import ReviewModals, { ReviewModal } from './ReviewModals';
import { STAGE_STEPS, applicationStatusMeta, applicationsListPath } from './statusMeta';
import useApplicationReview from '../../../hooks/postpaid/useApplicationReview';
import usePostpaidApplication from '../../../hooks/postpaid/usePostpaidApplication';
import usePostpaidSettings from '../../../hooks/postpaid/usePostpaidSettings';
import {
    AdminApplicationDocument,
    PostpaidApplicationDetail as ApplicationDetail,
    PostpaidApplicationStatus,
} from '../../../types/postpaid/applications';
import { plural } from '../../../utils/postpaid/applicationReview';
import { corporateLabel } from '../../../utils/postpaid/corporate';
import AdminName from '../common/AdminName';
import DetailHeader from '../common/DetailHeader';

const REVIEWABLE: PostpaidApplicationStatus[] = ['submitted', 'inReview', 'infoRequested'];

const stageIndexOf = (stage: string | null) => STAGE_STEPS.findIndex(step => step.key === stage);

const contactLine = (detail: ApplicationDetail) =>
    [detail.corporate?.contactPersonName, detail.corporate?.email, detail.corporate?.mobileNo]
        .filter(Boolean)
        .join(' · ');

const metaLine = (detail: ApplicationDetail) =>
    [
        detail.reference,
        `Form ${detail.form?.name ? `${detail.form.name} ` : ''}v${detail.formVersion}`,
        detail.submittedAt ? `Submitted ${formatShortDateTime(detail.submittedAt)}` : null,
    ]
        .filter(Boolean)
        .join(' · ');

const PostpaidApplicationDetail = () => {
    const { id = '' } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const sessionUsername = useAppSelector(state => state.reducer.auth.username);
    const { detail, isLoading, loadFailed, refetch } = usePostpaidApplication(id || null);
    const { settings } = usePostpaidSettings();
    const review = useApplicationReview({ onChanged: refetch });
    const [modal, setModal] = useState<ReviewModal>({ kind: 'none' });

    const closeModal = useCallback(() => setModal({ kind: 'none' }), []);
    const onView = useCallback(
        (document: AdminApplicationDocument) => review.openDocument(id, document),
        [review, id]
    );
    const onVerify = useCallback(
        (document: AdminApplicationDocument) =>
            review.reviewDocument(id, document.id, 'verified', ''),
        [review, id]
    );
    const onRejectDocument = useCallback(
        (document: AdminApplicationDocument) => setModal({ kind: 'rejectDocument', document }),
        []
    );
    const onPrimary = useCallback(
        (action: DecisionAction) =>
            action === 'startReview' ? review.startReview(id) : review.approve(id),
        [review, id]
    );

    if (isLoading && !detail) return <Skeleton active paragraph={{ rows: 8 }} />;
    if (loadFailed || !detail) {
        return (
            <Result
                status="warning"
                title="This application could not be loaded"
                extra={
                    <Flex gap={8} justify="center">
                        <Button onClick={() => navigate(applicationsListPath())}>
                            Back to list
                        </Button>
                        <Button type="primary" onClick={refetch}>
                            Try again
                        </Button>
                    </Flex>
                }
            />
        );
    }

    const canReview = REVIEWABLE.includes(detail.status);
    const decision = approvalGateOf(detail, settings?.approvalLimit);
    const status = applicationStatusMeta(detail.status, detail.pendingApprovalId);
    const contact = contactLine(detail);
    const isMine = String(detail.pendingApproval?.requestedBy) === String(sessionUsername);
    const actions = {
        onRequestInfo: () => setModal({ kind: 'request' }),
        onReject: () => setModal({ kind: 'reject' }),
    };

    return (
        <Flex vertical gap={16}>
            <DetailHeader
                icon={<FileTextOutlined />}
                title={corporateLabel(detail.corporate, detail.corporateId)}
                backLabel="Back to applications"
                onBack={() => navigate(applicationsListPath())}
                tags={
                    <>
                        <StatusTag tone={status.tone} label={status.label} />
                        {detail.openRequests > 0 && (
                            <StatusTag
                                tone="warning"
                                label={`${plural(detail.openRequests, 'open request')}`}
                            />
                        )}
                    </>
                }
                meta={
                    <Flex align="center" gap={6} wrap>
                        <Typography.Text className="text-sm text-textBody">
                            {metaLine(detail)}
                            {detail.reviewedBy ? ' · Reviewer:' : ''}
                        </Typography.Text>
                        {detail.reviewedBy && (
                            <AdminName
                                username={detail.reviewedBy}
                                name={detail.reviewerName}
                                avatar={false}
                            />
                        )}
                    </Flex>
                }
                contact={contact || undefined}
                actions={
                    <ReviewActions
                        decision={decision}
                        status={detail.status}
                        isBusy={review.isBusy}
                        onPrimary={onPrimary}
                        {...actions}
                    />
                }
                below={
                    <Steps
                        size="small"
                        current={stageIndexOf(detail.stage)}
                        status={detail.status === 'rejected' ? 'error' : 'process'}
                        items={STAGE_STEPS.map(step => ({ title: step.title }))}
                    />
                }
            />
            <Row gutter={[20, 20]}>
                <Col xs={24} xl={16}>
                    <Flex vertical gap={16}>
                        <DocumentsPanel
                            detail={detail}
                            canReview={canReview}
                            isBusy={review.isBusy}
                            openingId={review.openingId}
                            onView={onView}
                            onVerify={onVerify}
                            onReject={onRejectDocument}
                        />
                        <AnswersPanel detail={detail} />
                    </Flex>
                </Col>
                <Col xs={24} xl={8}>
                    <Flex vertical gap={16}>
                        <AssessmentPanel
                            detail={detail}
                            isBusy={review.isBusy}
                            onAssess={() => review.assess(id)}
                        />
                        <DecisionPanel
                            detail={detail}
                            decision={decision}
                            isBusy={review.isBusy}
                            isMine={isMine}
                            onPrimary={onPrimary}
                            {...actions}
                        />
                        <ActivityPanel detail={detail} />
                    </Flex>
                </Col>
            </Row>
            <ReviewModals
                detail={detail}
                modal={modal}
                canReview={canReview}
                review={review}
                onClose={closeModal}
            />
        </Flex>
    );
};

export default PostpaidApplicationDetail;
