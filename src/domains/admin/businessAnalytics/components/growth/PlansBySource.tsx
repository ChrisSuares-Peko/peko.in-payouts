import { Card, Flex } from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import TypographyText from '@components/atomic/typography/typographyText';

import { PlanRow } from '../../types';
import { formatCount } from '../../utils/format';
import { CARD_CLASS, TABLE_CLASS, TOTAL_ROW_CLASS } from '../../utils/styles';
import SectionHeader from '../common/SectionHeader';

const valueClass = (value: number, row: PlanRow) => {
    if (row.isTotal) return 'font-semibold text-brandColor';
    return value === 0 ? 'text-textGray' : 'font-semibold';
};

const renderValue = (value: number, row: PlanRow) => (
    <span className={valueClass(value, row)}>{formatCount(value)}</span>
);

const columns = [
    {
        title: <span className="sr-only">Source</span>,
        dataIndex: 'source',
        key: 'source',
        width: 90,
        render: (source: string) => <span className="font-semibold">{source}</span>,
    },
    {
        title: 'Free (Basic)',
        dataIndex: 'free',
        key: 'free',
        width: 90,
        align: 'right' as const,
        render: renderValue,
    },
    {
        title: 'Peko Go',
        dataIndex: 'go',
        key: 'go',
        width: 70,
        align: 'right' as const,
        render: renderValue,
    },
    {
        title: 'Peko+',
        dataIndex: 'plus',
        key: 'plus',
        width: 60,
        align: 'right' as const,
        render: renderValue,
    },
    {
        title: 'Total',
        dataIndex: 'total',
        key: 'total',
        width: 60,
        align: 'right' as const,
        render: renderValue,
    },
];

const PlansBySource = ({ plans }: { plans: PlanRow[] }) => (
    <Flex vertical gap={12} className="h-full">
        <SectionHeader
            index={2}
            title="Plans by sign-up source"
            info="Businesses on each plan (Free, Peko Go, Peko+), counted once in their highest plan. Partner-branded plans are included; add-ons like eSign are not."
            reserveSubtitleSpace
        />
        <Card className={`${CARD_CLASS} flex-1 [&_.ant-card-body]:!pt-2`}>
            {/* Scrolls sideways only when the card is narrower than the table (phones). Also drops the
                empty toolbar margin GenericTable renders above the table and tightens the header's
                top padding, so the header sits close to the card's top edge. */}
            <div className="w-full overflow-x-auto [&>.ant-flex:first-child]:!mb-0 [&_.ant-table-thead>tr>th]:!pt-2">
                <GenericTable
                    columns={columns}
                    dataSource={plans}
                    rowKey="key"
                    className={TABLE_CLASS}
                    rowClassName={(row: PlanRow) => (row.isTotal ? TOTAL_ROW_CLASS : '')}
                />
            </div>
            <TypographyText className="mt-3 block text-xs text-textGray">
                This table groups businesses by plan. Paying in Active subscribers only counts
                businesses that paid more than ₹0, and also includes add-ons, so the two numbers can
                differ.
            </TypographyText>
        </Card>
    </Flex>
);

export default PlansBySource;
