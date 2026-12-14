import { Alert, Flex, Typography } from 'antd';

import { paysByLabel } from './statusMeta';
import { PostpaidAccountDetail } from '../../../types/postpaid/accounts';
import { formatMoney } from '../../../utils/postpaid/money';
import ReviewCard from '../applications/ReviewCard';

const { Text } = Typography;

export const MANDATE_WARNING = 'The mandate won’t grow with the limit.';

const paymentNote = (detail: PostpaidAccountDetail) => {
    if (detail.paymentMethod !== 'autopay') {
        return 'The corporate pays each bill by bank transfer and submits the UTR.';
    }
    if (!detail.mandate) return 'Autopay is on, but no card mandate is active yet.';
    return `Card mandate ${detail.mandate.status} · up to ${formatMoney(detail.creditLimit)} a charge`;
};

const AccountPaymentCard = ({ detail }: { detail: PostpaidAccountDetail }) => {
    const autopay = detail.paymentMethod === 'autopay';
    const pendingLimit = detail.pendingApproval?.payload?.toLimit as string | number | undefined;
    return (
        <ReviewCard title="How they pay" className="h-full">
            <Flex vertical gap={2}>
                <Text className="text-base font-semibold text-textHeadings">
                    {paysByLabel(detail)}
                </Text>
                <Text className="text-sm text-textBody">{paymentNote(detail)}</Text>
            </Flex>
            {autopay && pendingLimit !== undefined && (
                <Alert
                    type="warning"
                    showIcon
                    className="rounded-xl"
                    message={MANDATE_WARNING}
                    description={`If the new limit is approved, autopay can’t charge more than ${formatMoney(detail.creditLimit)} until the corporate sets up a new mandate.`}
                />
            )}
        </ReviewCard>
    );
};

export default AccountPaymentCard;
