import { Card, Col, Flex, Row } from 'antd';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';

import TypographyText from '@components/atomic/typography/typographyText';

import { CustomerSource, CustomerSourceTone, KpiItem } from '../../types';
import { formatCount, percentOf } from '../../utils/format';
import { CARD_CLASS } from '../../utils/styles';
import SectionHeader from '../common/SectionHeader';
import StatCard from '../common/StatCard';

const SLICE_CLASS: Record<CustomerSourceTone, string> = {
    brand: 'fill-brandColor',
    ink: 'fill-ink',
    neutral: 'fill-borderStrong',
};

const DOT_CLASS: Record<CustomerSourceTone, string> = {
    brand: 'bg-brandColor',
    ink: 'bg-ink',
    neutral: 'bg-borderStrong',
};

interface ActiveCustomersProps {
    sources: CustomerSource[];
    kpis: KpiItem[];
}

const ActiveCustomers = ({ sources, kpis }: ActiveCustomersProps) => {
    const total = sources.reduce((sum, source) => sum + source.count, 0);

    return (
        <Flex vertical gap={12}>
            <SectionHeader
                index={1}
                title="Active customers"
                info="Active subscribers, split by how they joined: directly, through a partner, or through a reseller."
            />
            <Row gutter={[16, 16]}>
                <Col xs={24} xl={10}>
                    <Card className={CARD_CLASS}>
                        <Flex
                            align="center"
                            justify="center"
                            wrap="wrap"
                            gap={28}
                            className="h-full"
                        >
                            <div className="relative size-48 shrink-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={sources}
                                            dataKey="count"
                                            nameKey="label"
                                            innerRadius="72%"
                                            outerRadius="98%"
                                            paddingAngle={2}
                                            startAngle={90}
                                            endAngle={-270}
                                            strokeWidth={0}
                                        >
                                            {sources.map(source => (
                                                <Cell
                                                    key={source.key}
                                                    className={SLICE_CLASS[source.tone]}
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
                                        active customers
                                    </TypographyText>
                                </Flex>
                            </div>
                            <Flex vertical className="min-w-48 flex-1">
                                {sources.map((source, i) => (
                                    <Flex
                                        key={source.key}
                                        align="center"
                                        gap={10}
                                        className={`py-3 ${i < sources.length - 1 ? 'border-b border-borderDivider' : ''}`}
                                    >
                                        <span
                                            className={`size-2.5 rounded-full ${DOT_CLASS[source.tone]}`}
                                        />
                                        <TypographyText className="flex-1 text-sm">
                                            {source.label}
                                        </TypographyText>
                                        <TypographyText className="text-sm font-semibold">
                                            {formatCount(source.count)}
                                        </TypographyText>
                                        <TypographyText className="w-10 text-end text-xs text-textGray">
                                            {percentOf(source.count, total)}%
                                        </TypographyText>
                                    </Flex>
                                ))}
                            </Flex>
                        </Flex>
                    </Card>
                </Col>
                <Col xs={24} xl={14}>
                    <Row gutter={[16, 16]}>
                        {kpis.map(item => (
                            <Col key={item.key} xs={24} sm={12}>
                                <StatCard item={item} />
                            </Col>
                        ))}
                    </Row>
                </Col>
            </Row>
        </Flex>
    );
};

export default ActiveCustomers;
