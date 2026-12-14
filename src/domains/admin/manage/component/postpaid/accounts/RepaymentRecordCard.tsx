import { CheckCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { Flex, Typography } from 'antd';

import MonthlyReviewNote from './MonthlyReviewNote';
import { repaymentRecord } from './statusMeta';
import { PostpaidAccountDetail } from '../../../types/postpaid/accounts';
import ReviewCard from '../applications/ReviewCard';

const { Text } = Typography;

const RepaymentRecordCard = ({ detail }: { detail: PostpaidAccountDetail }) => {
    const record = repaymentRecord(detail.bills);
    return (
        <ReviewCard
            title="Repayment record"
            subtitle={
                record.total
                    ? `${record.onTime} of ${record.total} ${record.total === 1 ? 'bill' : 'bills'} paid on time`
                    : 'No bills have been issued yet.'
            }
            className="h-full"
        >
            {record.rows.length > 0 && (
                <Flex vertical>
                    {record.rows.map(row => (
                        <Flex
                            key={row.key}
                            justify="space-between"
                            align="center"
                            gap={12}
                            className="border-t border-borderDivider py-2 first:border-t-0"
                        >
                            <Text className="text-sm text-textHeadings">{row.month}</Text>
                            <Text className="text-sm text-textBody">{row.amount}</Text>
                            <Flex align="center" gap={6}>
                                {row.ok ? (
                                    <CheckCircleFilled className="text-statusSuccessText" />
                                ) : (
                                    <ExclamationCircleFilled className="text-statusWarningText" />
                                )}
                                <Text className="text-sm text-textBody">{row.label}</Text>
                            </Flex>
                        </Flex>
                    ))}
                </Flex>
            )}
            {detail.behaviour && (
                <MonthlyReviewNote
                    behaviour={detail.behaviour}
                    pendingApprovalId={detail.pendingApprovalId}
                />
            )}
        </ReviewCard>
    );
};

export default RepaymentRecordCard;
