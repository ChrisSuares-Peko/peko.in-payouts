import { useMemo, useState } from 'react';

import { Card, Flex } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import PeriodBarChart from './PeriodBarChart';
import { ServiceDetail, ServiceMeasure, ServicePeriod, ServiceTrendMetric } from '../../types';
import {
    PERIOD_TEXT,
    trendFormatters,
    trendLabel,
    trendPoints,
    trendSummary,
    visibleSources,
} from '../../utils/services';
import { CARD_CLASS, CARD_SUBTITLE_CLASS, CARD_TITLE_CLASS } from '../../utils/styles';
import PillToggle from '../common/PillToggle';
import SectionHeader from '../common/SectionHeader';

const METRICS: ServiceTrendMetric[] = ['amount', 'transactions', 'newCustomers'];

const SECTION_TEXT: Record<ServiceMeasure, { title: string; info: string }> = {
    gmv: {
        title: 'GMV and orders over time',
        info: 'GMV (or subscription revenue for plans and add-ons, including tax), orders (or subscriptions) or new customers for this service in each week, month or year.',
    },
    collected: {
        title: 'Collected and payments over time',
        info: 'Money collected through this service (paid payments only; it is not GMV), payments or new customers in each week, month or year.',
    },
    subscriptionRevenue: {
        title: 'Subscription revenue over time',
        info: 'GMV (or subscription revenue for plans and add-ons, including tax), orders (or subscriptions) or new customers for this service in each week, month or year.',
    },
};

interface GmvOverTimeProps {
    index: number;
    detail: ServiceDetail;
    period: ServicePeriod;
}

const GmvOverTime = ({ index, detail, period }: GmvOverTimeProps) => {
    const [metric, setMetric] = useState<ServiceTrendMetric>('amount');
    const buckets = detail.series[period];
    const points = useMemo(
        () => trendPoints(buckets, metric, visibleSources(detail)),
        [buckets, metric, detail]
    );
    const { short, exact } = trendFormatters(metric);
    const options = METRICS.map(value => ({ label: trendLabel(detail.measure, value), value }));
    const section = SECTION_TEXT[detail.measure];

    return (
        <Flex vertical gap={12}>
            <SectionHeader index={index} title={section.title} info={section.info} />
            <Card className={CARD_CLASS}>
                <Flex justify="space-between" align="start" wrap="wrap" gap={12}>
                    <Flex vertical>
                        <TypographyText className={CARD_TITLE_CLASS}>
                            {detail.name} · {trendLabel(detail.measure, metric)} per{' '}
                            {PERIOD_TEXT[period].noun}
                        </TypographyText>
                        <TypographyText className={CARD_SUBTITLE_CLASS}>
                            {trendSummary(buckets, detail.measure, metric, period)}
                        </TypographyText>
                    </Flex>
                    <PillToggle options={options} value={metric} onChange={setMetric} />
                </Flex>
                <PeriodBarChart points={points} formatValue={short} formatExact={exact} />
            </Card>
        </Flex>
    );
};

export default GmvOverTime;
