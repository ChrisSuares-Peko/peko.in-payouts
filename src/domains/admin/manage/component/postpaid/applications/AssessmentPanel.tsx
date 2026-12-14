import { Button, Flex, Progress, Typography } from 'antd';

import { StatusTag } from '@components/molecular/statusTag';
import whitelabel from '@src/whitelabel';
import { formatShortDateTime } from '@utils/dateFormat';

import AssessmentSteps from './AssessmentSteps';
import ReviewCard from './ReviewCard';
import { PostpaidApplicationDetail } from '../../../types/postpaid/applications';
import { formatMoney } from '../../../utils/postpaid/money';
import { DECISION_META } from '../../../utils/postpaid/ruleEngineForm';
import AdminName from '../common/AdminName';

const { Text } = Typography;

type AssessmentPanelProps = {
    detail: PostpaidApplicationDetail;
    isBusy: boolean;
    onAssess: () => Promise<unknown>;
};

const ASSESSABLE = ['submitted', 'inReview', 'infoRequested'];

const AssessmentPanel = ({ detail, isBusy, onAssess }: AssessmentPanelProps) => {
    const canAssess = ASSESSABLE.includes(detail.status) && !detail.pendingApprovalId;
    const [latest] = detail.assessments;

    if (!latest) {
        return (
            <ReviewCard title="Assessment">
                <Text className="text-sm text-textBody">
                    No score yet: the engine could not run when the application was submitted.
                </Text>
                {canAssess && (
                    <Button
                        type="primary"
                        loading={isBusy}
                        onClick={() => onAssess()}
                        className="self-start"
                    >
                        Run assessment
                    </Button>
                )}
            </ReviewCard>
        );
    }

    const decision = DECISION_META[latest.decision];
    return (
        <ReviewCard
            title="Assessment"
            extra={
                canAssess && (
                    <Button
                        type="link"
                        size="small"
                        className="h-auto p-0"
                        loading={isBusy}
                        onClick={() => onAssess()}
                    >
                        Run again
                    </Button>
                )
            }
        >
            <Flex align="center" gap={14}>
                <Progress
                    type="circle"
                    size={76}
                    percent={latest.score}
                    strokeColor={whitelabel.colors.primary}
                    format={() => (
                        <Text className="text-lg font-semibold text-textHeadings">
                            {latest.score}
                        </Text>
                    )}
                />
                <Flex vertical gap={6}>
                    <Text className="text-sm text-textBody">
                        {latest.tier} tier · limit to offer{' '}
                        <Text className="font-semibold text-textHeadings">
                            {formatMoney(latest.suggestedLimit)}
                        </Text>
                    </Text>
                    <StatusTag tone={decision.tone} label={decision.label} className="w-fit" />
                </Flex>
            </Flex>
            <AssessmentSteps assessment={latest} />
            <Flex align="center" gap={4} wrap>
                <Text className="text-xs text-muted">
                    Engine #{latest.ruleEngineId} v{latest.ruleEngineVersion} ·{' '}
                    {latest.createdBy ? 'run by' : 'scored automatically on'}
                </Text>
                {latest.createdBy && (
                    <>
                        <AdminName
                            username={latest.createdBy}
                            name={latest.createdByName}
                            avatar={false}
                        />
                        <Text className="text-xs text-muted">on</Text>
                    </>
                )}
                <Text className="text-xs text-muted">{formatShortDateTime(latest.createdAt)}</Text>
            </Flex>
        </ReviewCard>
    );
};

export default AssessmentPanel;
