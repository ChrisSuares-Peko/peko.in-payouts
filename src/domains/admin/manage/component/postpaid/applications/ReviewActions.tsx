import { Button, Flex, Popconfirm, Tooltip } from 'antd';

import { DecisionAction, DecisionState } from './approvalGate';
import { PostpaidApplicationStatus } from '../../../types/postpaid/applications';

type ReviewActionsProps = {
    decision: DecisionState;
    status: PostpaidApplicationStatus;
    isBusy: boolean;
    primaryFirst?: boolean;
    onPrimary: (action: DecisionAction) => void;
    onRequestInfo: () => void;
    onReject: () => void;
};

const REVIEWABLE: PostpaidApplicationStatus[] = ['submitted', 'inReview', 'infoRequested'];
const REJECTABLE: PostpaidApplicationStatus[] = ['inReview', 'infoRequested'];

const ReviewActions = ({
    decision,
    status,
    isBusy,
    primaryFirst = false,
    onPrimary,
    onRequestInfo,
    onReject,
}: ReviewActionsProps) => {
    if (!REVIEWABLE.includes(status)) return null;
    const { primary } = decision;

    const primaryButton =
        primary &&
        (primary.action === 'approve' ? (
            <Popconfirm
                title={decision.confirm}
                okText={decision.kind === 'sendForApproval' ? 'Send' : 'Approve'}
                disabled={!primary.enabled || isBusy}
                onConfirm={() => onPrimary('approve')}
            >
                <Tooltip title={primary.enabled ? undefined : primary.hint}>
                    <Button type="primary" disabled={!primary.enabled || isBusy}>
                        {primary.label}
                    </Button>
                </Tooltip>
            </Popconfirm>
        ) : (
            <Button type="primary" loading={isBusy} onClick={() => onPrimary(primary.action)}>
                {primary.label}
            </Button>
        ));

    const secondary = (
        <>
            <Button disabled={isBusy} onClick={onRequestInfo}>
                Request documents
            </Button>
            {REJECTABLE.includes(status) && (
                <Button danger disabled={isBusy} onClick={onReject}>
                    Reject
                </Button>
            )}
        </>
    );

    return (
        <Flex gap={8} wrap>
            {primaryFirst ? primaryButton : secondary}
            {primaryFirst ? secondary : primaryButton}
        </Flex>
    );
};

export default ReviewActions;
