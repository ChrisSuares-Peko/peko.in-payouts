import { Typography } from 'antd';
import { Cell, Pie, PieChart } from 'recharts';

import palette from '@src/whitelabel/palette';

const { Text } = Typography;

const usageColor = (percent: number): string => {
    if (percent >= 90) return palette.danger;
    if (percent >= 70) return palette.orange;
    return palette.dodgerBlue;
};

const UsageGauge = ({ percent }: { percent: number }) => (
    <div className="relative" role="img" aria-label={`${percent}% used`}>
        <PieChart width={128} height={88}>
            <Pie
                data={[
                    { name: 'used', value: Math.max(percent, 0.0001) },
                    { name: 'left', value: Math.max(100 - percent, 0) },
                ]}
                dataKey="value"
                cx="50%"
                cy="100%"
                innerRadius={46}
                outerRadius={62}
                startAngle={180}
                endAngle={0}
                stroke="none"
            >
                <Cell fill={usageColor(percent)} />
                <Cell fill={palette.gaugeTrack} />
            </Pie>
        </PieChart>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center">
            <Text className="text-lg font-semibold leading-none text-textHeadings">{percent}%</Text>
            <Text className="text-[10px] text-textGreyLight">used</Text>
        </div>
    </div>
);

export default UsageGauge;
