import { useMemo } from 'react';

import { Card, Flex } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import PeriodBarChart from './PeriodBarChart';
import { ServiceDetail, ServicePeriod } from '../../types';
import { formatCount } from '../../utils/format';
import {
    PERIOD_OPTIONS,
    PERIOD_TEXT,
    adoptionPoints,
    adoptionSummary,
    totalAcrossSources,
    visibleSources,
} from '../../utils/services';
import { CARD_CLASS, CARD_SUBTITLE_CLASS, CARD_TITLE_CLASS } from '../../utils/styles';
import PillToggle from '../common/PillToggle';
import SectionHeader from '../common/SectionHeader';

interface AdoptionOverTimeProps {
    index: number;
    detail: ServiceDetail;
    period: ServicePeriod;
    onPeriodChange: (period: ServicePeriod) => void;
}

const AdoptionOverTime = ({ index, detail, period, onPeriodChange }: AdoptionOverTimeProps) => {
    const points = useMemo(
        () => adoptionPoints(detail.series[period], visibleSources(detail)),
        [detail, period]
    );

    return (
        <Flex vertical gap={12}>
            <SectionHeader
                index={index}
                title="Customer adoption over time"
                info="How many customers have adopted this service: total customers (everyone who has used it at least once) at the end of each week, month or year."
            />
            <Card className={CARD_CLASS}>
                <Flex justify="space-between" align="start" wrap="wrap" gap={12}>
                    <Flex vertical>
                        <TypographyText className={CARD_TITLE_CLASS}>
                            {detail.name} · customer adoption · {PERIOD_TEXT[period].range}
                        </TypographyText>
                        <TypographyText className={CARD_SUBTITLE_CLASS}>
                            {adoptionSummary(
                                points,
                                detail.totalCustomersOnPeko,
                                totalAcrossSources(detail, 'totalCustomers')
                            )}
                        </TypographyText>
                    </Flex>
                    <PillToggle
                        options={PERIOD_OPTIONS}
                        value={period}
                        onChange={onPeriodChange}
                        tone="brand"
                    />
                </Flex>
                <PeriodBarChart
                    points={points}
                    formatValue={formatCount}
                    formatExact={formatCount}
                />
            </Card>
        </Flex>
    );
};

export default AdoptionOverTime;
