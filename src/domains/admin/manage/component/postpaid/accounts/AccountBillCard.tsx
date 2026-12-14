import { Flex, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { StatusTag } from '@components/molecular/statusTag';
import { formatShortDate } from '@utils/dateFormat';

import { billMonthLabel, currentBillMeta, paymentsListPath } from './statusMeta';
import { PostpaidAccountDetail } from '../../../types/postpaid/accounts';
import { formatMoney } from '../../../utils/postpaid/money';
import { ordinal } from '../../../utils/postpaid/settingsText';
import ReviewCard from '../applications/ReviewCard';

const { Text } = Typography;

const Line = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <Flex justify="space-between" gap={12}>
        <Text className="text-sm text-textBody">{label}</Text>
        <Text className="text-sm font-medium text-textHeadings">{value}</Text>
    </Flex>
);

const AccountBillCard = ({ detail }: { detail: PostpaidAccountDetail }) => {
    const bill = detail.currentBill;
    const meta = currentBillMeta(bill);
    const waiting = detail.payments.find(
        payment => payment.method === 'bankTransfer' && payment.status === 'initiated'
    );
    const month = billMonthLabel(bill?.billMonth, 'MMMM YYYY');

    return (
        <ReviewCard title={bill ? `${month} bill` : 'Current bill'} className="h-full">
            {!bill ? (
                <Text className="text-sm text-textBody">
                    No bills yet. The first bill is issued on {formatShortDate(detail.nextBillOn)}.
                </Text>
            ) : (
                <Flex vertical gap={8}>
                    <Flex vertical gap={2}>
                        <Text className="text-2xl font-semibold text-textHeadings">
                            {formatMoney(bill.issued ? bill.amountDue : bill.spendSoFar)}
                        </Text>
                        <Text className="text-sm text-textBody">
                            {bill.issued ? 'amount due' : 'spend so far'}
                        </Text>
                    </Flex>
                    <Line
                        label="Status"
                        value={<StatusTag tone={meta.tone} label={meta.label} />}
                    />
                    <Line label="Bill day" value={`${ordinal(detail.billingDay)} of each month`} />
                    {bill.issueDate && (
                        <Line label="Issued on" value={formatShortDate(bill.issueDate)} />
                    )}
                    {bill.dueDate && <Line label="Due on" value={formatShortDate(bill.dueDate)} />}
                </Flex>
            )}
            {waiting && (
                <Flex
                    justify="space-between"
                    align="center"
                    gap={12}
                    wrap
                    className="rounded-xl bg-bgLightGray px-3 py-2"
                >
                    <Text className="text-xs text-textBody">
                        {formatMoney(waiting.amount)} bank transfer submitted{' '}
                        {formatShortDate(waiting.createdAt)}, waiting to be verified.
                    </Text>
                    <Link to={paymentsListPath()} className="text-xs font-medium text-brandColor">
                        Verify
                    </Link>
                </Flex>
            )}
        </ReviewCard>
    );
};

export default AccountBillCard;
