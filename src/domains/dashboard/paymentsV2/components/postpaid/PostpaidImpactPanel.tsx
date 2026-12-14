import { Flex, Typography } from 'antd';

import { PostpaidEligibility } from '../../../postpaid/types';
import { formatMoney } from '../../../postpaid/utils/applicationMeta';
import {
    availableAfterPayment,
    billAfterPayment,
    billMonthName,
    settlementLine,
} from '../../utils/postpaidCheckout';

const { Text } = Typography;

type Row = { label: string; value: string; strong?: boolean };

const ImpactRow = ({ label, value, strong }: Row) => (
    <Flex justify="space-between" gap={12}>
        <Text className="text-sm text-textBody">{label}</Text>
        <Text
            className={`text-sm ${strong ? 'font-semibold text-textHeadings' : 'text-textHeadings'}`}
        >
            {value}
        </Text>
    </Flex>
);

type PostpaidImpactPanelProps = {
    eligibility: PostpaidEligibility;
    payable: number;
    withAvailable?: boolean;
};

const PostpaidImpactPanel = ({
    eligibility,
    payable,
    withAvailable = false,
}: PostpaidImpactPanelProps) => {
    const month = billMonthName(eligibility);
    const rows: Row[] = [
        ...(withAvailable
            ? [
                  { label: 'Available credit now', value: formatMoney(eligibility.available) },
                  {
                      label: 'Available after this payment',
                      value: formatMoney(availableAfterPayment(eligibility, payable)),
                  },
              ]
            : []),
        { label: `${month} bill so far`, value: formatMoney(eligibility.billSoFar) },
        { label: 'This payment', value: `+ ${formatMoney(payable)}` },
        {
            label: `${month} bill after this`,
            value: formatMoney(billAfterPayment(eligibility, payable)),
            strong: true,
        },
    ];
    return (
        <Flex vertical gap={8} className="rounded-xl bg-impactReportCardBg px-4 py-3">
            {rows.map(row => (
                <ImpactRow key={row.label} {...row} />
            ))}
            <Text className="text-xs text-textGreyLight">{settlementLine(eligibility)}</Text>
        </Flex>
    );
};

export default PostpaidImpactPanel;
