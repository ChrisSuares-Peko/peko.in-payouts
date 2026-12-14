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

import { useRenewalSeries } from '../../hooks/useBusinessAnalytics';
import { RenewalPeriod, RenewalPoint, RenewalView } from '../../types';
import { formatCount, percentOf } from '../../utils/format';
import { CARD_CLASS, CARD_SUBTITLE_CLASS, CARD_TITLE_CLASS } from '../../utils/styles';
import PillToggle from '../common/PillToggle';
import SectionHeader from '../common/SectionHeader';

const VIEW_OPTIONS: { label: string; value: RenewalView }[] = [
    { label: 'Renewed vs lost', value: 'renewedVsLost' },
    { label: 'Upcoming', value: 'upcoming' },
];

const PERIOD_OPTIONS: { label: string; value: RenewalPeriod }[] = [
    { label: 'Per day', value: 'day' },
    { label: 'Per month', value: 'month' },
];

// Upcoming draws the same two bars, but they mean "set to renew" and "leaving" over the coming period.
const VIEW_TEXT: Record<
    RenewalView,
    { title: string; positive: string; negative: string; range: Record<RenewalPeriod, string> }
> = {
    renewedVsLost: {
        title: 'Renewed vs lost',
        positive: 'Renewed',
        negative: 'Lost',
        range: { day: 'last 30 days', month: 'last 12 months' },
    },
    upcoming: {
        title: 'Upcoming renewals',
        positive: 'Set to renew',
        negative: 'Leaving',
        range: { day: 'next 30 days', month: 'next 12 months' },
    },
};

// Each stacked segment is drawn 2px shorter so renewed and lost sit apart with rounded ends.
// An empty <g /> (not null) for zero-height segments, since recharts' shape type requires an element.
const stackedSegment = (className: string) => (props: any) => {
    const { y, height } = props;
    if (!height) return <g />;
    return (
        <Rectangle
            {...props}
            y={y + 1}
            height={Math.max(height - 2, 0)}
            radius={4}
            className={className}
        />
    );
};

const RenewedBar = stackedSegment('fill-success');
const LostBar = stackedSegment('fill-danger');

// Plain <text> so the label never wraps to the bar's width.
const BarLabel = ({ x, y, width, value }: any) =>
    value ? (
        <text
            x={Number(x) + Number(width) / 2}
            y={Number(y) - 6}
            textAnchor="middle"
            className="fill-textPrimary text-[10px] font-semibold"
        >
            {value}
        </text>
    ) : null;

const RenewalTooltip = ({
    active,
    payload,
    view = 'renewedVsLost',
}: TooltipProps<number, string> & { view?: RenewalView }) => {
    if (!active || !payload?.length) return null;
    const point = payload[0].payload as RenewalPoint;
    const text = VIEW_TEXT[view];
    return (
        <div className="rounded-lg border border-borderGray bg-white px-3 py-2 text-sm shadow-md">
            <strong>{point.label}</strong> · {point.renewed} {text.positive.toLowerCase()} ·{' '}
            {point.lost} {text.negative.toLowerCase()}
            {view === 'upcoming' &&
                ` · ${percentOf(point.renewed, point.renewed + point.lost)}% set to renew`}
        </div>
    );
};

const LegendDot = ({ className, label }: { className: string; label: string }) => (
    <Flex align="center" gap={6}>
        <span className={`size-2.5 rounded-sm ${className}`} />
        <TypographyText className="text-xs text-textGray">{label}</TypographyText>
    </Flex>
);

const RenewalsChurn = () => {
    const { isLoading, series, view, setView, period, setPeriod } = useRenewalSeries();
    const renewed = series.reduce((sum, point) => sum + point.renewed, 0);
    const lost = series.reduce((sum, point) => sum + point.lost, 0);
    const text = VIEW_TEXT[view];
    const unit = period === 'day' ? 'day' : 'month';
    const summary =
        view === 'renewedVsLost'
            ? `${percentOf(renewed, renewed + lost)}% renewal rate, ${percentOf(lost, renewed + lost)}% churn. The % above each bar is the renewal rate for that ${unit}.`
            : `${renewed} set to renew, ${lost} leaving. The number above each bar is how many are set to renew that ${unit}; hover a bar for the %.`;
    // Renewed vs lost labels each bar with its renewal rate. Upcoming labels it with the count set to
    // renew, or "N leaving" when everyone due that day or month is leaving.
    const barLabel = (point: RenewalPoint) => {
        const due = point.renewed + point.lost;
        if (due === 0) return '';
        if (view === 'renewedVsLost') return `${percentOf(point.renewed, due)}%`;
        return point.renewed > 0
            ? formatCount(point.renewed)
            : `${formatCount(point.lost)} leaving`;
    };
    const chartData = series.map(point => ({ ...point, barLabel: barLabel(point) }));

    return (
        <Flex vertical gap={12}>
            <SectionHeader
                index={2}
                title="Renewals and churn"
                info="Renewed vs lost subscriptions by day or month, or the renewals coming up next."
                subtitle="Each subscription renews on the date it started. For example, subscribed on the 23rd, renews on the 23rd."
            />
            <Card className={CARD_CLASS}>
                <Flex justify="space-between" align="start" wrap="wrap" gap={12}>
                    <Flex vertical gap={6}>
                        <Flex vertical>
                            <TypographyText className={CARD_TITLE_CLASS}>
                                {text.title} · {text.range[period]}
                            </TypographyText>
                            {series.length > 0 && (
                                <TypographyText className={CARD_SUBTITLE_CLASS}>
                                    {summary}
                                </TypographyText>
                            )}
                        </Flex>
                        <Flex gap={16}>
                            <LegendDot className="bg-success" label={text.positive} />
                            <LegendDot className="bg-danger" label={text.negative} />
                        </Flex>
                    </Flex>
                    <Flex wrap="wrap" gap={8}>
                        <PillToggle options={VIEW_OPTIONS} value={view} onChange={setView} />
                        <PillToggle
                            options={PERIOD_OPTIONS}
                            value={period}
                            onChange={setPeriod}
                            tone="brand"
                        />
                    </Flex>
                </Flex>
                {isLoading && <Skeleton active paragraph={{ rows: 6 }} className="mt-4" />}
                {!isLoading && series.length === 0 && (
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="No data for this view yet"
                        className="mt-4"
                    />
                )}
                {!isLoading && series.length > 0 && (
                    <div className="mt-4 w-full overflow-x-auto">
                        <ResponsiveContainer width="100%" height={300} minWidth={760}>
                            <BarChart
                                data={chartData}
                                barCategoryGap="22%"
                                margin={{ top: 20, right: 12, left: 12, bottom: 0 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis
                                    dataKey="label"
                                    tickLine={false}
                                    axisLine={false}
                                    interval={0}
                                    fontSize={12}
                                    // 30 day labels would crowd, so every other one; months all fit.
                                    tickFormatter={(value: string, index: number) =>
                                        period === 'month' || index % 2 === 1 ? value : ''
                                    }
                                />
                                <Tooltip content={<RenewalTooltip view={view} />} cursor={false} />
                                <Bar
                                    dataKey="renewed"
                                    stackId="renewals"
                                    maxBarSize={32}
                                    shape={RenewedBar}
                                />
                                <Bar
                                    dataKey="lost"
                                    stackId="renewals"
                                    maxBarSize={32}
                                    shape={LostBar}
                                >
                                    <LabelList dataKey="barLabel" content={BarLabel} />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </Card>
        </Flex>
    );
};

export default RenewalsChurn;
