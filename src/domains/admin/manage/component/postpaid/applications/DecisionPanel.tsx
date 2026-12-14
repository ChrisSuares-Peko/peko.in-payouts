import { CheckCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { Alert, Flex, Typography } from 'antd';

import { DecisionAction, DecisionState } from './approvalGate';
import ReviewActions from './ReviewActions';
import ReviewCard from './ReviewCard';
import { PostpaidApplicationDetail } from '../../../types/postpaid/applications';
import { corporateLabel } from '../../../utils/postpaid/corporate';
import { formatMoney } from '../../../utils/postpaid/money';
// import { PAYMENT_METHOD_LABELS } from '../../../utils/postpaid/settingsForm';
import PendingChangeBanner from '../common/PendingChangeBanner';

const { Text } = Typography;

type DecisionPanelProps = {
    detail: PostpaidApplicationDetail;
    decision: DecisionState;
    isBusy: boolean;
    isMine: boolean;
    onPrimary: (action: DecisionAction) => void;
    onRequestInfo: () => void;
    onReject: () => void;
};

const pendingSummary = (detail: PostpaidApplicationDetail) => {
    const limit = detail.pendingApproval?.payload?.creditLimit as number | string | undefined;
    const company = corporateLabel(detail.corporate, detail.corporateId);
    return limit !== undefined ? `${formatMoney(limit)} for ${company}` : null;
};

const DecisionPanel = ({
    detail,
    decision,
    isBusy,
    isMine,
    onPrimary,
    onRequestInfo,
    onReject,
}: DecisionPanelProps) => {
    const { offer, account } = detail;

    return (
        <ReviewCard title="Decision">
            {decision.kind === 'pending' && detail.pendingApprovalId && (
                <PendingChangeBanner
                    kind="application"
                    approvalId={detail.pendingApprovalId}
                    summary={pendingSummary(detail)}
                    requestedBy={detail.pendingApproval?.requestedBy}
                    requestedByName={detail.pendingApproval?.requestedByName}
                    requestedAt={detail.pendingApproval?.createdAt}
                    isMine={isMine}
                />
            )}
            {detail.status === 'approved' && offer && (
                <Alert
                    type="success"
                    showIcon
                    className="rounded-xl"
                    message={`Approved with a limit of ${formatMoney(offer.creditLimit)}`}
                    description={
                        // Autopay is not offered for now; every account pays by bank transfer.
                        // account
                        //     ? `Postpaid is active. Bills are paid by ${offer.paymentMethod ? PAYMENT_METHOD_LABELS[offer.paymentMethod].toLowerCase() : 'the chosen method'}.`
                        //     : 'Waiting for the corporate to choose a payment method and activate Postpaid.'
                        account
                            ? 'Postpaid is active. Bills are paid by bank transfer.'
                            : 'Waiting for the corporate to accept the agreement and activate Postpaid.'
                    }
                />
            )}
            {detail.status === 'rejected' && (
                <Alert
                    type="info"
                    showIcon
                    className="rounded-xl"
                    message="Not approved"
                    description={detail.remarks || 'No reason was recorded.'}
                />
            )}
            {decision.sentence && (
                <Text className="text-sm text-textHeadings">{decision.sentence}</Text>
            )}
            {decision.checklist.length > 0 && (
                <Flex vertical gap={6}>
                    {decision.checklist.map(item => (
                        <Flex key={item.key} align="center" gap={8}>
                            {item.ok ? (
                                <CheckCircleFilled className="text-statusSuccessText" />
                            ) : (
                                <ExclamationCircleFilled className="text-statusWarningText" />
                            )}
                            <Text className="text-sm text-textBody">{item.text}</Text>
                        </Flex>
                    ))}
                </Flex>
            )}
            <ReviewActions
                decision={decision}
                status={detail.status}
                isBusy={isBusy}
                primaryFirst
                onPrimary={onPrimary}
                onRequestInfo={onRequestInfo}
                onReject={onReject}
            />
            {(decision.kind === 'approve' || decision.kind === 'sendForApproval') && (
                <Text className="text-xs text-muted">
                    Approving sends the offer to the corporate. They pick how to pay and activate it
                    from their Postpaid page.
                </Text>
            )}
        </ReviewCard>
    );
};

export default DecisionPanel;
