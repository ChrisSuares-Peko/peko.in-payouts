import { Descriptions, Flex, Typography } from 'antd';

import { StatusTag } from '@components/molecular/statusTag';
import { formatShortDate, formatShortDateTime } from '@utils/dateFormat';

import { billMonthLabel, daysOverdue } from './statusMeta';
import { PostpaidPaymentDetail } from '../../../types/postpaid/payments';
import { corporateLabel } from '../../../utils/postpaid/corporate';
import { formatMoney } from '../../../utils/postpaid/money';
import { billStatusMeta } from '../accounts/statusMeta';

const { Text } = Typography;

type PaymentSummaryProps = {
    detail: PostpaidPaymentDetail;
};

const BillLine = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <Flex justify="space-between" gap={12}>
        <Text className="text-sm text-textBody">{label}</Text>
        <Text className="text-sm font-medium text-textHeadings">{value}</Text>
    </Flex>
);

const PaymentSummary = ({ detail }: PaymentSummaryProps) => {
    const { bill } = detail;
    const meta = billStatusMeta(bill);
    const overdue = bill && bill.status === 'overdue' ? daysOverdue(bill) : 0;

    return (
        <Flex vertical gap={16}>
            <Descriptions size="small" column={1} colon={false}>
                <Descriptions.Item label="Corporate">
                    <Text className="text-sm font-medium text-textHeadings">
                        {detail.corporateName ||
                            corporateLabel(detail.corporate, detail.corporateId)}
                    </Text>
                </Descriptions.Item>
                {detail.corporate?.username && (
                    <Descriptions.Item label="Expected remark">
                        <Flex vertical gap={0}>
                            <Text
                                copyable={{ text: detail.corporate.username }}
                                className="text-sm font-medium text-textHeadings"
                            >
                                {detail.corporate.username}
                            </Text>
                            <Text className="text-xs text-textBody">
                                Look for it in the bank narration.
                            </Text>
                        </Flex>
                    </Descriptions.Item>
                )}
                <Descriptions.Item label="Amount">
                    <Text className="text-sm font-medium text-textHeadings">
                        {formatMoney(detail.amount)}
                    </Text>
                </Descriptions.Item>
                {detail.status === 'success' && detail.receivedAmount !== null && (
                    <Descriptions.Item label="Received">
                        <Text className="text-sm font-medium text-textHeadings">
                            {formatMoney(detail.receivedAmount)}
                            {detail.valueDate ? ` on ${formatShortDate(detail.valueDate)}` : ''}
                        </Text>
                    </Descriptions.Item>
                )}
                <Descriptions.Item label="Reference (UTR)">
                    {detail.reference ?? '–'}
                </Descriptions.Item>
                <Descriptions.Item label="Submitted">
                    {formatShortDateTime(detail.createdAt)}
                </Descriptions.Item>
                <Descriptions.Item label="Note from the corporate">
                    {detail.note || '–'}
                </Descriptions.Item>
            </Descriptions>
            <Flex vertical gap={8} className="rounded-xl bg-bgLightGray p-4">
                <Text className="text-sm font-semibold text-textHeadings">
                    {bill
                        ? `Pays ${billMonthLabel(bill.billMonth, 'MMMM YYYY')} bill`
                        : 'No bill yet'}
                </Text>
                {bill ? (
                    <>
                        <BillLine label="Bill amount" value={formatMoney(bill.totalAmount)} />
                        {Number(bill.paidAmount) > 0 && (
                            <BillLine label="Already paid" value={formatMoney(bill.paidAmount)} />
                        )}
                        <BillLine label="Due date" value={formatShortDate(bill.dueDate)} />
                        <BillLine
                            label="Status"
                            value={
                                <Flex align="center" gap={6}>
                                    <StatusTag tone={meta.tone} label={meta.label} />
                                    {overdue > 0 && (
                                        <Text className="text-sm text-textBody">
                                            {overdue} {overdue === 1 ? 'day' : 'days'}
                                        </Text>
                                    )}
                                </Flex>
                            }
                        />
                    </>
                ) : (
                    <Text className="text-sm text-textBody">
                        The transfer arrived before the account’s next bill was issued. It is
                        recorded against the account and counts towards the next bill.
                    </Text>
                )}
            </Flex>
        </Flex>
    );
};

export default PaymentSummary;
