import { Flex, Typography } from 'antd';

import {
    DetailStat,
    KeyValueRow,
    KeyValueTable,
    SectionCard,
} from '@components/molecular/postpaidUi';

import { PostpaidOffer } from '../../types';
import { formatDate, formatMoney } from '../../utils/applicationMeta';
import { ordinal } from '../../utils/landingData';
import { serviceLabelOf } from '../../utils/walletMeta';

// const retriesOf = (days: number[]) =>
//     days.length
//         ? `We retry ${days.join(' and ')} ${days.length === 1 ? 'day' : 'days'} later`
//         : 'No retries';

const OfferCard = ({ offer }: { offer: PostpaidOffer }) => {
    const rows: KeyValueRow[] = [
        {
            key: 'billing',
            label: 'Billing',
            value: `One bill a month, on the ${ordinal(offer.billingDay)} if you activate today. First bill on ${formatDate(offer.firstBillOn)}`,
        },
        {
            key: 'due',
            label: 'Due',
            value: `Pay within ${offer.paymentDays} days of each bill, or the Monday after when that day falls on a weekend`,
        },
        // { key: 'retries', label: 'If autopay fails', value: retriesOf(offer.retryDays) },
        { key: 'late', label: 'Late payment', value: 'Postpaid pauses until the bill is paid' },
        {
            key: 'services',
            label: 'Eligible services',
            value: offer.eligibleServices.length
                ? [...new Set(offer.eligibleServices.map(serviceLabelOf))].join(', ')
                : '-',
        },
        ...(offer.fees
            ? [
                  {
                      key: 'fees',
                      label: 'Late fee',
                      value: `${formatMoney(offer.fees.lateFee)} when a bill is still unpaid ${offer.fees.graceDays} days after its due date, added to the next bill`,
                  },
              ]
            : []),
    ];
    return (
        <SectionCard title="Your offer">
            <Flex vertical gap={4}>
                <DetailStat label="Credit limit" value={formatMoney(offer.creditLimit)} size="xl" />
                <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                    Use it for eligible services on Peko. Your limit is reviewed every month, based
                    on how you pay.
                </Typography.Text>
            </Flex>
            <KeyValueTable rows={rows} />
        </SectionCard>
    );
};

export default OfferCard;
