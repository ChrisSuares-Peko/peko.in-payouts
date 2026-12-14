import { ReactNode } from 'react';

import { Col, Empty, Flex, Row, Skeleton, Typography } from 'antd';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';

import { formatNumberWithLocalString } from '@utils/priceFormat';

import { VendorSubscription } from '../apis';
import useSubscriptionListApi from '../hooks/useSubscriptionListApi';

const { Text } = Typography;

const STATUS_COLORS: Record<string, string> = {
    active: '#05BE63',
    completed: '#2563eb',
};

const statusColor = (status: string) => STATUS_COLORS[status?.toLowerCase()] ?? '#ef4444';

// doc §31 dates arrive as 'YYYY-MM-DD HH:MM:SS' — only the date part is shown here.
const fmtDate = (value?: string): string => {
    if (!value) return '—';
    const datePart = value.split(' ')[0];
    const parsed = new Date(datePart);
    return Number.isNaN(parsed.getTime())
        ? datePart
        : parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const planLabel = (row: VendorSubscription): string =>
    [row.subscription || row.product, row.variant_id ? `(Plan ${row.variant_id})` : null]
        .filter(Boolean)
        .join(' ');

const SubscriptionTextCard = ({
    label,
    value,
    valueColor,
}: {
    label: string;
    value: ReactNode;
    valueColor?: string;
}) => (
    <Col span={12} sm={8} md={6} lg={4}>
        <Flex vertical gap={10}>
            <Text className="text-gray-400">{label}</Text>
            <Text style={valueColor ? { color: valueColor } : undefined}>{value}</Text>
        </Flex>
    </Col>
);

const SubscriptionCard = ({ row }: { row: VendorSubscription }) => (
    <Flex
        className="flex-col h-full p-8 px-5 sm:px-10 mt-5 border border-gray-200 border-solid w-full md:flex-row rounded-2xl xs:bg-bgLightGray md:bg-white"
        justify="space-between"
        align="center"
    >
        <Flex className="flex flex-1">
            <Row gutter={[10, 20]} className="w-full">
                <Row>
                    <Text className="text-xl font-medium">{planLabel(row)}</Text>
                </Row>
                <Row className="w-full" gutter={[0, 10]}>
                    <SubscriptionTextCard label="Business Name" value={row.business_name || '—'} />
                    <SubscriptionTextCard label="Class" value={row.class || '—'} />
                    <SubscriptionTextCard label="Brand" value={row.brand || '—'} />
                    <SubscriptionTextCard
                        label="Amount"
                        value={`₹ ${formatNumberWithLocalString(row.amount)}`}
                    />
                    <SubscriptionTextCard
                        label="Validity"
                        value={`${fmtDate(row.start_date)} – ${fmtDate(row.end_date)}`}
                    />
                    <SubscriptionTextCard
                        label="Status"
                        value={row.status || '—'}
                        valueColor={statusColor(row.status)}
                    />
                </Row>
            </Row>
        </Flex>
    </Flex>
);

// Trademark Protection (and any other subscription service) has no post-payment registration
// form — Create Order (doc §19) is its only activation step — so this is where the corporate
// sees what happened to a subscription afterwards: plan, amount, validity, status, wallet.
const SubscriptionHistory = () => {
    const location = useLocation();
    const { bid: bidParam } = useParams<{ bid?: string }>();
    const [searchParams] = useSearchParams();
    const navState = location.state as { bid?: string; businessName?: string } | null;
    const bid = bidParam || navState?.bid || searchParams.get('bid') || null;
    const businessName = navState?.businessName;

    const { subscriptions, isLoading } = useSubscriptionListApi(bid);

    let body: ReactNode;
    if (!bid) {
        body = (
            <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No business selected — open this page from a subscription service's business picker."
                className="py-10"
            />
        );
    } else if (isLoading) {
        body = <Skeleton active paragraph={{ rows: 6 }} />;
    } else if (subscriptions.length === 0) {
        body = (
            <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No subscriptions yet for this business"
                className="py-10"
            />
        );
    } else {
        body = (
            <Flex vertical>
                {subscriptions.map(row => (
                    <SubscriptionCard key={row.subscription_id} row={row} />
                ))}
            </Flex>
        );
    }

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-[1500px] mx-auto">
                <div className="flex flex-col gap-1 mb-[26px]">
                    <Text className="!text-[24px] !font-medium !text-[#171717] !leading-[1.12]">
                        Subscription History
                    </Text>
                    {businessName && (
                        <Text className="!text-[14px] !text-[#8C8C8C]">{businessName}</Text>
                    )}
                </div>

                {body}
            </div>
        </div>
    );
};

export default SubscriptionHistory;
