import { Card, Empty, Flex, Skeleton } from 'antd';
import {
    Bar,
    BarChart,
    CartesianGrid,
    LabelList,
    Rectangle,
    ResponsiveContainer,
    Tooltip,
    TooltipProps,
    XAxis,
} from 'recharts';

import TypographyText from '@components/atomic/typography/typographyText';

import { useSalesSeries } from '../../hooks/useBusinessAnalytics';
import { SalesMetric, SalesPeriod, SalesPoint } from '../../types';
import { formatCompactINR, formatFullINR } from '../../utils/format';
import { CARD_CLASS, CARD_SUBTITLE_CLASS, CARD_TITLE_CLASS } from '../../utils/styles';
import PillToggle from '../common/PillToggle';
import SectionHeader from '../common/SectionHeader';

const METRIC_OPTIONS: { label: string; value: SalesMetric }[] = [
    { label: 'GMV', value: 'sales' },
    { label: 'Net revenue', value: 'netRevenue' },
];

const PERIOD_OPTIONS: { label: string; value: SalesPeriod }[] = [
    { label: 'Day', value: 'day' },
    { label: 'Week', value: 'week' },
    { label: 'Month', value: 'month' },
    { label: 'Quarter', value: 'quarter' },
];

const PERIOD_RANGE: Record<SalesPeriod, string> = {
    day: 'last 30 days',
    week: 'last 12 weeks',
    month: 'last 12 months',
    quarter: 'last 4 quarters',
};

// Fill comes from the theme class so white-label builds recolour the bars automatically.
const BrandBar = (props: any) => <Rectangle {...props} className="fill-brandColor" />;

// Drawn as plain <text> so recharts doesn't wrap "₹20.1 L" to the bar's width.
const ValueLabel = ({ x, y, width, value }: any) => (
    <text
        x={Number(x) + Number(width) / 2}
        y={Number(y) - 6}
        textAnchor="middle"
        className="fill-textPrimary text-[11px] font-semibold"
    >
        {formatCompactINR(Number(value))}
    </text>
);

const SalesTooltip = ({ active, payload }: TooltipProps<number, string>) => {
    if (!active || !payload?.length) return null;
    const point = payload[0].payload as SalesPoint;
    return (
        <div className="rounded-lg border border-borderGray bg-white px-3 py-2 text-sm shadow-md">
            {point.fullLabel}:{' '}
            <strong className="text-brandColor">{formatFullINR(point.value)}</strong>
        </div>
    );
};

const summarise = (series: SalesPoint[]) => {
    const total = series.reduce((sum, point) => sum + point.value, 0);
    const best = series.reduce<SalesPoint | undefined>(
        (top, point) => (!top || point.value > top.value ? point : top),
        undefined
    );
    return best
        ? `Total ${formatCompactINR(total)}. Best: ${best.fullLabel} at ${formatCompactINR(best.value)}.`
        : '';
};

const SalesPerformance = () => {
    const { isLoading, series, metric, setMetric, period, setPeriod } = useSalesSeries();
    const metricLabel = metric === 'sales' ? 'GMV' : 'Net revenue';

    return (
        <Flex vertical gap={12}>
            <SectionHeader
                index={3}
                title="Performance"
                info="GMV or net revenue over time, by day, week, month or quarter. GMV uses the order date; revenue uses the payment date."
            />
            <Card className={CARD_CLASS}>
                <Flex justify="space-between" align="start" wrap="wrap" gap={12}>
                    <Flex vertical>
                        <TypographyText className={CARD_TITLE_CLASS}>
                            {metricLabel} · {PERIOD_RANGE[period]}
                        </TypographyText>
                        <TypographyText className={CARD_SUBTITLE_CLASS}>
                            {summarise(series)}
                        </TypographyText>
                    </Flex>
                    <Flex wrap="wrap" gap={8}>
                        <PillToggle options={METRIC_OPTIONS} value={metric} onChange={setMetric} />
                        <PillToggle
                            options={PERIOD_OPTIONS}
                            value={period}
                            onChange={setPeriod}
                            tone="brand"
                        />
                    </Flex>
                </Flex>
                {isLoading && <Skeleton active paragraph={{ rows: 5 }} className="mt-4" />}
                {!isLoading && series.length === 0 && (
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="No data for this view yet"
                        className="mt-4"
                    />
                )}
                {!isLoading && series.length > 0 && (
                    <div className="mt-4 w-full overflow-x-auto">
                        <ResponsiveContainer width="100%" height={260} minWidth={600}>
                            <BarChart
                                data={series}
                                margin={{ top: 24, right: 12, left: 12, bottom: 0 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis
                                    dataKey="label"
                                    tickLine={false}
                                    axisLine={false}
                                    interval={0}
                                    fontSize={12}
                                />
                                <Tooltip content={<SalesTooltip />} cursor={false} />
                                <Bar
                                    dataKey="value"
                                    maxBarSize={36}
                                    radius={[4, 4, 0, 0]}
                                    minPointSize={2}
                                    shape={BrandBar}
                                >
                                    <LabelList dataKey="value" content={ValueLabel} />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </Card>
        </Flex>
    );
};

export default SalesPerformance;
