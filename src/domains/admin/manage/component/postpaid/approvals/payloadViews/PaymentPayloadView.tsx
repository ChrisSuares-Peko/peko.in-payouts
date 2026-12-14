import { Descriptions, Flex, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { paths } from '@routes/paths';
import { formatShortDate } from '@utils/dateFormat';

import { PayloadViewProps } from './types';
import { formatMoney } from '../../../../utils/postpaid/money';

const text = (value: unknown) =>
    value === undefined || value === null || value === '' ? '–' : String(value);

const PaymentPayloadView = ({ row }: PayloadViewProps) => {
    const data = row.payload ?? {};
    const reversal = row.type === 'paymentReversal';
    const paymentId = data.paymentId ?? row.referenceId;
    const accountId = data.creditAccountId;
    const allocation = (data.allocation ?? {}) as Record<string, string | number>;
    const paymentsPath = `${paths.systemUser.postpaid}/${paths.postpaidAdmin.payments}`;
    return (
        <Descriptions bordered size="small" column={1} className="rounded-xl">
            <Descriptions.Item label="Payment">
                <Link
                    to={`${paymentsPath}?tab=${reversal ? 'verified' : 'toVerify'}&open=${paymentId}`}
                    className="text-sm font-medium text-brandColor"
                >
                    Payment #{String(paymentId)}
                </Link>
            </Descriptions.Item>
            <Descriptions.Item label="Account">
                {accountId ? (
                    <Link
                        to={`${paths.systemUser.postpaid}/${paths.postpaidAdmin.accounts}/${accountId}`}
                        className="text-sm font-medium text-brandColor"
                    >
                        Account #{String(accountId)}
                    </Link>
                ) : (
                    '–'
                )}
            </Descriptions.Item>
            <Descriptions.Item label="Reference (UTR)">{text(data.reference)}</Descriptions.Item>
            {!reversal && (
                <Descriptions.Item label="Submitted">
                    {formatMoney(data.submittedAmount as string)}
                </Descriptions.Item>
            )}
            <Descriptions.Item label={reversal ? 'Amount reversed' : 'Received'}>
                <Typography.Text className="text-sm font-medium text-textHeadings">
                    {formatMoney(data.receivedAmount as string)}
                </Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="Value date">
                {data.valueDate ? formatShortDate(String(data.valueDate)) : '–'}
            </Descriptions.Item>
            {reversal && Object.keys(allocation).length > 0 && (
                <Descriptions.Item label="Bills that reopen">
                    <Flex vertical gap={2}>
                        {Object.entries(allocation).map(([billId, amount]) => (
                            <Typography.Text key={billId} className="text-sm text-textHeadings">
                                Bill #{billId} · {formatMoney(amount)}
                            </Typography.Text>
                        ))}
                    </Flex>
                </Descriptions.Item>
            )}
            <Descriptions.Item label="Remarks">{text(data.remarks)}</Descriptions.Item>
        </Descriptions>
    );
};

export default PaymentPayloadView;
