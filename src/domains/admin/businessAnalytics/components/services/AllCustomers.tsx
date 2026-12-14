import { useMemo, useState } from 'react';

import { ArrowLeftOutlined, SearchOutlined, TeamOutlined } from '@ant-design/icons';
import { Button, Card, Flex, Input } from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import TypographyText from '@components/atomic/typography/typographyText';

import { customerColumns } from './customerColumns';
import { ServiceCustomers, ServicePeriod } from '../../types';
import { customersWindow, rankedByText } from '../../utils/customers';
import { formatCount } from '../../utils/format';
import { matchesText } from '../../utils/services';
import {
    CARD_CLASS,
    CARD_SUBTITLE_CLASS,
    CARD_TITLE_CLASS,
    LABELLED_TABLE_CLASS,
} from '../../utils/styles';
import SectionHeader from '../common/SectionHeader';

interface AllCustomersProps {
    customers: ServiceCustomers;
    period: ServicePeriod;
    isLoading: boolean;
    onBack: () => void;
}

const AllCustomers = ({ customers, period, isLoading, onBack }: AllCustomersProps) => {
    const [query, setQuery] = useState('');
    const columns = useMemo(
        () => customerColumns(customers.measure, { sortable: true, rankBadge: false }),
        [customers.measure]
    );
    const visible = useMemo(
        () => customers.customers.filter(customer => matchesText(customer.name, query)),
        [customers.customers, query]
    );

    return (
        <Flex vertical gap={12}>
            <Button
                type="link"
                icon={<ArrowLeftOutlined />}
                onClick={onBack}
                className="!h-auto self-start !p-0 !font-semibold !text-brandColor"
            >
                Back to services overview
            </Button>
            <SectionHeader index={<TeamOutlined />} title="All customers" />
            <Card className={CARD_CLASS}>
                <Flex vertical gap={16}>
                    <Flex vertical>
                        <TypographyText className={CARD_TITLE_CLASS}>
                            {customers.name} · all customers · {customersWindow(period)}
                        </TypographyText>
                        <TypographyText className={CARD_SUBTITLE_CLASS}>
                            {formatCount(visible.length)} of{' '}
                            {formatCount(customers.customersInPeriod)} shown · ranked by{' '}
                            {rankedByText(customers.measure)} in the selected period · click a
                            column to sort
                        </TypographyText>
                    </Flex>
                    <Input
                        allowClear
                        size="large"
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                        prefix={<SearchOutlined className="text-textGray" />}
                        placeholder="Search customers by name"
                        aria-label="Search customers"
                        className="!rounded-full !border-borderDivider !bg-surfaceGray"
                    />
                    <div className="w-full overflow-x-auto [&>.ant-flex:first-child]:!mb-0">
                        <GenericTable
                            columns={columns}
                            dataSource={visible}
                            rowKey="businessId"
                            loading={isLoading}
                            className={LABELLED_TABLE_CLASS}
                            showSorterTooltip={false}
                            locale={{ emptyText: 'No customers match this search' }}
                        />
                    </div>
                </Flex>
            </Card>
        </Flex>
    );
};

export default AllCustomers;
