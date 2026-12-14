import { useMemo } from 'react';

import { ArrowRightOutlined } from '@ant-design/icons';
import { Button, Card, Empty, Flex, Skeleton } from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import TypographyText from '@components/atomic/typography/typographyText';

import { customerColumns } from './customerColumns';
import { ServiceCustomers, ServiceDetail, ServicePeriod } from '../../types';
import { customersWindow, topCustomersSummary } from '../../utils/customers';
import { formatCount } from '../../utils/format';
import {
    CARD_CLASS,
    CARD_SUBTITLE_CLASS,
    CARD_TITLE_CLASS,
    LABELLED_TABLE_CLASS,
} from '../../utils/styles';
import SectionHeader from '../common/SectionHeader';

interface TopCustomersProps {
    index: number;
    detail: ServiceDetail;
    period: ServicePeriod;
    customers?: ServiceCustomers;
    isLoading: boolean;
    hasFailed: boolean;
    onRetry: () => void;
    onViewAll: () => void;
}

const TopCustomers = ({
    index,
    detail,
    period,
    customers,
    isLoading,
    hasFailed,
    onRetry,
    onViewAll,
}: TopCustomersProps) => {
    const measure = customers?.measure;
    const columns = useMemo(
        () => (measure ? customerColumns(measure, { sortable: false, rankBadge: true }) : []),
        [measure]
    );
    const hasCustomers = !!customers && customers.customersInPeriod > 0;
    const summary = hasCustomers ? topCustomersSummary(customers, detail.name) : undefined;

    return (
        <Flex vertical gap={12}>
            <SectionHeader
                index={index}
                title="Top customers"
                info="Customers of this service ranked by GMV (amount collected for Payment Links and QR Payments) in the selected period. Last order and status use each customer's latest order of this service at any time: Active within 30 days, At risk 31–90 days, Lapsed 91–180 days, Lost after 180 days."
            />
            <Card className={CARD_CLASS}>
                <Flex vertical gap={16}>
                    <Flex vertical>
                        <TypographyText className={CARD_TITLE_CLASS}>
                            {detail.name} · top customers · {customersWindow(period)}
                        </TypographyText>
                        {summary && (
                            <TypographyText className={CARD_SUBTITLE_CLASS}>
                                {summary.lead}
                                <span className="font-semibold text-brandColor">
                                    {summary.share}
                                </span>
                                {summary.rest}
                            </TypographyText>
                        )}
                    </Flex>
                    {!customers && isLoading && (
                        <Skeleton active title={false} paragraph={{ rows: 5 }} />
                    )}
                    {hasFailed && (
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="Top customers could not be loaded right now"
                        >
                            <Button onClick={onRetry}>Try again</Button>
                        </Empty>
                    )}
                    {customers && !hasCustomers && (
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="No customers in this period"
                        />
                    )}
                    {hasCustomers && (
                        <>
                            <div className="w-full overflow-x-auto [&>.ant-flex:first-child]:!mb-0">
                                <GenericTable
                                    columns={columns}
                                    dataSource={customers.customers}
                                    rowKey="businessId"
                                    loading={isLoading}
                                    className={LABELLED_TABLE_CLASS}
                                />
                            </div>
                            <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
                                <TypographyText className="text-xs text-textGray">
                                    Showing top {customers.customers.length} of{' '}
                                    {formatCount(customers.customersInPeriod)} customers
                                </TypographyText>
                                <Button
                                    type="primary"
                                    shape="round"
                                    icon={<ArrowRightOutlined />}
                                    iconPosition="end"
                                    onClick={onViewAll}
                                >
                                    View all customers
                                </Button>
                            </Flex>
                        </>
                    )}
                </Flex>
            </Card>
        </Flex>
    );
};

export default TopCustomers;
