import { useMemo } from 'react';

import { Card, Col, Empty, Flex, Row } from 'antd';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';

import GenericTable from '@components/atomic/GenericTable';
import TypographyText from '@components/atomic/typography/typographyText';

import { ApiSource, ServiceDetail, ServicePeriod } from '../../types';
import { formatCount, percentOf } from '../../utils/format';
import {
    PERIOD_TEXT,
    changeBetween,
    currentAndPrevious,
    sourceActivity,
    totalAcrossSources,
    visibleSources,
} from '../../utils/services';
import { CARD_CLASS, TABLE_CLASS } from '../../utils/styles';
import ChangePill from '../common/ChangePill';
import SectionHeader from '../common/SectionHeader';

const SOURCE_FILL: Record<ApiSource, string> = {
    Direct: 'fill-brandColor',
    Partner: 'fill-brandColor/45',
    Reseller: 'fill-brandColor/30',
};

const SOURCE_DOT: Record<ApiSource, string> = {
    Direct: 'bg-brandColor',
    Partner: 'bg-brandColor/45',
    Reseller: 'bg-brandColor/30',
};

interface SourceRow {
    key: ApiSource;
    source: ApiSource;
    activeCustomers: number;
    totalCustomers: number;
    newNow: number;
    newBefore: number;
    share: number;
}

const SourceDot = ({ source }: { source: ApiSource }) => (
    <Flex className={`size-2.5 shrink-0 rounded-full ${SOURCE_DOT[source]}`} />
);

const renderCount = (value: number) => <span className="font-semibold">{formatCount(value)}</span>;

const sourceColumns = (period: ServicePeriod) => [
    {
        title: 'Source',
        dataIndex: 'source',
        key: 'source',
        width: 110,
        neverFold: true,
        render: (source: ApiSource) => (
            <Flex align="center" gap={8}>
                <SourceDot source={source} />
                <span className="font-semibold">{source}</span>
            </Flex>
        ),
    },
    {
        title: 'Active customers',
        dataIndex: 'activeCustomers',
        key: 'activeCustomers',
        width: 120,
        align: 'right' as const,
        render: renderCount,
    },
    {
        title: 'Total customers',
        dataIndex: 'totalCustomers',
        key: 'totalCustomers',
        width: 120,
        align: 'right' as const,
        render: renderCount,
    },
    {
        title: `New ${PERIOD_TEXT[period].current}`,
        dataIndex: 'newNow',
        key: 'newNow',
        width: 120,
        align: 'right' as const,
        render: renderCount,
    },
    {
        title: 'vs previous',
        dataIndex: 'newBefore',
        key: 'newBefore',
        width: 100,
        align: 'right' as const,
        render: (newBefore: number, row: SourceRow) => (
            <ChangePill change={changeBetween(row.newNow, newBefore)} variant="text" />
        ),
    },
    {
        title: 'Share',
        dataIndex: 'share',
        key: 'share',
        width: 80,
        align: 'right' as const,
        neverFold: true,
        render: (share: number) => <span className="font-semibold">{share}%</span>,
    },
];

interface WhoUsesItProps {
    detail: ServiceDetail;
    period: ServicePeriod;
}

const WhoUsesIt = ({ detail, period }: WhoUsesItProps) => {
    const total = totalAcrossSources(detail, 'totalCustomers');
    const columns = useMemo(() => sourceColumns(period), [period]);
    const rows = useMemo((): SourceRow[] => {
        const { current, previous } = currentAndPrevious(detail.series[period]);
        return visibleSources(detail).map(source => {
            const customers = detail.sources.find(row => row.source === source);
            return {
                key: source,
                source,
                activeCustomers: customers?.activeCustomers ?? 0,
                totalCustomers: customers?.totalCustomers ?? 0,
                newNow: sourceActivity(current, source)?.newCustomers ?? 0,
                newBefore: sourceActivity(previous, source)?.newCustomers ?? 0,
                share: percentOf(customers?.totalCustomers ?? 0, total),
            };
        });
    }, [detail, period, total]);

    return (
        <Flex vertical gap={12}>
            <SectionHeader
                index={3}
                title="Who uses it"
                info="Customers of this service split by how they joined Peko: directly, through a partner, or through a reseller."
            />
            {total === 0 ? (
                <Card className={CARD_CLASS}>
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No customers yet" />
                </Card>
            ) : (
                <Row gutter={[16, 16]}>
                    <Col xs={24} xl={9}>
                        <Card className={CARD_CLASS}>
                            <Flex
                                align="center"
                                justify="center"
                                wrap="wrap"
                                gap={28}
                                className="h-full"
                            >
                                <Flex className="relative size-40 shrink-0">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={rows}
                                                dataKey="totalCustomers"
                                                nameKey="source"
                                                innerRadius="70%"
                                                outerRadius="98%"
                                                paddingAngle={rows.length > 1 ? 2 : 0}
                                                startAngle={90}
                                                endAngle={-270}
                                                strokeWidth={0}
                                            >
                                                {rows.map(row => (
                                                    <Cell
                                                        key={row.key}
                                                        className={SOURCE_FILL[row.source]}
                                                    />
                                                ))}
                                            </Pie>
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <Flex
                                        vertical
                                        align="center"
                                        justify="center"
                                        className="pointer-events-none absolute inset-0"
                                    >
                                        <TypographyText className="text-2xl font-bold leading-tight">
                                            {formatCount(total)}
                                        </TypographyText>
                                        <TypographyText className="text-xs text-textGray">
                                            customers
                                        </TypographyText>
                                    </Flex>
                                </Flex>
                                <Flex vertical className="min-w-40 flex-1">
                                    {rows.map((row, index) => (
                                        <Flex
                                            key={row.key}
                                            align="center"
                                            gap={10}
                                            className={`py-3 ${index < rows.length - 1 ? 'border-0 border-b border-borderDivider' : ''}`}
                                        >
                                            <SourceDot source={row.source} />
                                            <TypographyText className="flex-1 text-sm">
                                                {row.source}
                                            </TypographyText>
                                            <TypographyText className="text-sm font-semibold">
                                                {formatCount(row.totalCustomers)}
                                            </TypographyText>
                                            <TypographyText className="w-10 text-end text-xs text-textGray">
                                                {row.share}%
                                            </TypographyText>
                                        </Flex>
                                    ))}
                                </Flex>
                            </Flex>
                        </Card>
                    </Col>
                    <Col xs={24} xl={15}>
                        <Card className={`${CARD_CLASS} [&_.ant-card-body]:!pt-2`}>
                            <div className="w-full overflow-x-auto [&>.ant-flex:first-child]:!mb-0">
                                <GenericTable
                                    columns={columns}
                                    dataSource={rows}
                                    rowKey="key"
                                    className={TABLE_CLASS}
                                />
                            </div>
                        </Card>
                    </Col>
                </Row>
            )}
        </Flex>
    );
};

export default WhoUsesIt;
