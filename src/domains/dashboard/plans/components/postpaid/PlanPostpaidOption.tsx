import { accessKeys } from '@utils/accessKeys';

import PostpaidConfirmModal from '../../../paymentsV2/components/postpaid/PostpaidConfirmModal';
import PostpaidPaymentOption from '../../../paymentsV2/components/postpaid/PostpaidPaymentOption';
import { SubscriptionPostpaid } from '../../hooks/useSubscriptionPostpaid';

type Props = {
    postpaid: SubscriptionPostpaid;
    amount: number;
    serviceName: string;
    selected: boolean;
    onSelect: () => void;
    note?: string;
};

const PlanPostpaidOption = ({ postpaid, amount, serviceName, selected, onSelect, note }: Props) => {
    if (!postpaid.visible) return null;
    return (
        <>
            <PostpaidPaymentOption
                state={postpaid.state}
                eligibility={postpaid.eligibility}
                payable={amount}
                serviceKey={accessKeys.purchaseSubscription}
                serviceName={serviceName}
                selected={selected}
                busy={postpaid.isPaying}
                onSelect={onSelect}
                onRetry={postpaid.refetch}
            />
            <PostpaidConfirmModal
                open={postpaid.isConfirmOpen}
                eligibility={postpaid.eligibility}
                payable={amount}
                serviceLabel={serviceName}
                isPaying={postpaid.isPaying}
                onCancel={postpaid.closeConfirm}
                onConfirm={postpaid.confirm}
                note={note}
            />
        </>
    );
};

export default PlanPostpaidOption;
