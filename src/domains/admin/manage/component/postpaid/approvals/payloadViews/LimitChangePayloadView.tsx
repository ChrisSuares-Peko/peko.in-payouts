import { Descriptions, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { paths } from '@routes/paths';

import { PayloadViewProps } from './types';
import { formatMoney, limitDifference } from '../../../../utils/postpaid/money';

export { limitDifference };

const text = (value: unknown) =>
    value === undefined || value === null || value === '' ? '–' : String(value);

const LimitChangePayloadView = ({ row }: PayloadViewProps) => {
    const data = row.payload ?? {};
    const accountId = data.creditAccountId;
    return (
        <Descriptions bordered size="small" column={1} className="rounded-xl">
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
            <Descriptions.Item label="Now">
                {formatMoney(data.fromLimit as string)}
            </Descriptions.Item>
            <Descriptions.Item label="After approval">
                <Typography.Text className="text-sm font-medium text-textHeadings">
                    {formatMoney(data.toLimit as string)}
                </Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="Difference">
                {limitDifference(data.fromLimit, data.toLimit)}
            </Descriptions.Item>
            <Descriptions.Item label="Reason">{text(data.remarks)}</Descriptions.Item>
        </Descriptions>
    );
};

export default LimitChangePayloadView;
