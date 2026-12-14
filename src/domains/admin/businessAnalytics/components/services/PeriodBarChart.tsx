import { Empty } from 'antd';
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
    YAxis,
} from 'recharts';

import { ChartPoint } from '../../utils/services';

const ROOMY_BAR_COUNT = 12;

const MIN_CHART_WIDTH = 560;

const Y_AXIS_WIDTH = 64;

const DENSE_BAR_SLOT = 32;

const CHART_CLASS = [
    'mt-4 w-full overflow-x-auto',
    '[&_.recharts-cartesian-axis-tick-value]:fill-textGray',
    '[&_.recharts-cartesian-grid_line]:stroke-borderGray',
].join(' ');

const BrandBar = (props: any) => <Rectangle {...props} className="fill-brandColor" />;

const valueLabel =
    (formatValue: (value: number) => string, isDense: boolean) =>
    ({ x, y, width, value }: any) => (
        <text
            x={Number(x) + Number(width) / 2}
            y={Number(y) - 6}
            textAnchor="middle"
            className={`fill-textGray font-medium ${isDense ? 'text-[9px]' : 'text-[10px]'}`}
        >
            {formatValue(Number(value))}
        </text>
    );

const PeriodTooltip = ({
    active,
    payload,
    formatExact,
}: TooltipProps<number, string> & { formatExact?: (value: number) => string }) => {
    if (!active || !payload?.length || !formatExact) return null;
    const point = payload[0].payload as ChartPoint;
    return (
        <div className="rounded-lg border border-borderGray bg-white px-3 py-2 text-sm shadow-md">
            <div className="font-semibold">{point.fullLabel}</div>
            <div className="font-semibold text-brandColor">{formatExact(point.value)}</div>
            {point.breakdown.length > 1 && (
                <div className="text-xs text-textGray">
                    {point.breakdown
                        .map(({ source, value }) => `${source} ${formatExact(value)}`)
                        .join(' · ')}
                </div>
            )}
        </div>
    );
};

interface PeriodBarChartProps {
    points: ChartPoint[];
    formatValue: (value: number) => string;
    formatExact: (value: number) => string;
    allowDecimals?: boolean;
}

const PeriodBarChart = ({
    points,
    formatValue,
    formatExact,
    allowDecimals = false,
}: PeriodBarChartProps) => {
    if (points.every(point => !point.value)) {
        return (
            <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No data for this view yet"
                className="mt-4"
            />
        );
    }

    const isDense = points.length > ROOMY_BAR_COUNT;
    const minWidth = isDense
        ? Math.max(MIN_CHART_WIDTH, points.length * DENSE_BAR_SLOT + Y_AXIS_WIDTH)
        : MIN_CHART_WIDTH;

    return (
        <div className={CHART_CLASS}>
            <ResponsiveContainer width="100%" height={280} minWidth={minWidth}>
                <BarChart data={points} margin={{ top: 24, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} />
                    <YAxis
                        width={Y_AXIS_WIDTH}
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                        allowDecimals={allowDecimals}
                        tickFormatter={(value: number) => formatValue(value)}
                    />
                    <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        interval={0}
                        fontSize={isDense ? 9 : 11}
                    />
                    <Tooltip content={<PeriodTooltip formatExact={formatExact} />} cursor={false} />
                    <Bar dataKey="value" maxBarSize={44} radius={[6, 6, 0, 0]} shape={BrandBar}>
                        <LabelList dataKey="value" content={valueLabel(formatValue, isDense)} />
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

export default PeriodBarChart;
