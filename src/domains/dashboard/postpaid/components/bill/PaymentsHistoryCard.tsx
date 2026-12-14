import { Empty, Flex, Typography } from 'antd';

import { SectionCard, StatusTag } from '@components/molecular/postpaidUi';

import { PostpaidPayment } from '../../types';
import { formatDate, formatDateTime, formatMoney } from '../../utils/applicationMeta';
import { PAYMENT_METHOD_LABELS, paymentStatusMeta } from '../../utils/paymentMeta';

// Autopay is not offered for now; every payment listed here is a bank transfer.
const METHOD_LABEL = PAYMENT_METHOD_LABELS.bankTransfer;

type PaymentsHistoryCardProps = {
    payments: PostpaidPayment[];
    title?: string;
};

const PaymentRow = ({ payment }: { payment: PostpaidPayment }) => {
    const meta = paymentStatusMeta(payment);
    return (
        <Flex
            justify="space-between"
            align="start"
            gap={12}
            wrap
            className="border-b border-lineLight py-4 last:border-b-0 last:pb-0"
        >
            <Flex vertical gap={2}>
                <Typography.Text className="text-sm font-semibold text-ink">
                    {/* {PAYMENT_METHOD_LABELS[payment.method]} */}
                    {METHOD_LABEL}
                    {payment.reference ? ` · ${payment.reference}` : ''}
                </Typography.Text>
                <Typography.Text className="text-sm text-inkMuted">
                    {formatDateTime(payment.createdAt)}
                    {payment.attemptNo > 1 ? ` · attempt ${payment.attemptNo}` : ''}
                </Typography.Text>
                {payment.failureReason && (
                    <Typography.Text className="text-sm text-statusWarningText">
                        {payment.failureReason}
                    </Typography.Text>
                )}
                {payment.status === 'success' &&
                    payment.receivedAmount !== null &&
                    (String(payment.receivedAmount) !== String(payment.amount) ||
                        payment.valueDate) && (
                        <Typography.Text className="text-sm text-inkMuted">
                            Received {formatMoney(payment.receivedAmount)}
                            {payment.valueDate ? ` on ${formatDate(payment.valueDate)}` : ''}
                        </Typography.Text>
                    )}
                {payment.overSla && (
                    <Typography.Text className="text-sm text-inkMuted">
                        Taking longer than usual. We’re on it.
                    </Typography.Text>
                )}
            </Flex>
            <Flex vertical align="end" gap={4}>
                <Typography.Text className="font-semibold text-ink">
                    {formatMoney(payment.amount)}
                </Typography.Text>
                <StatusTag tone={meta.tone} label={meta.label} />
            </Flex>
        </Flex>
    );
};

const PaymentsHistoryCard = ({
    payments,
    title = 'Payments on this bill',
}: PaymentsHistoryCardProps) => (
    <SectionCard title={title} gap={0}>
        {payments.length ? (
            payments.map(payment => <PaymentRow key={payment.id} payment={payment} />)
        ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No payments yet." />
        )}
    </SectionCard>
);

export default PaymentsHistoryCard;
