import { Card, Col, Flex, Row, Skeleton, Tag } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import ServiceSearchBox from './ServiceSearchBox';
import { ServiceDetail, ServiceItem, ServicePeriod } from '../../types';
import {
    PERIOD_OPTIONS,
    PLANS_GROUP_LABEL,
    SERVICE_KPI_KEYS,
    buildServiceKpis,
} from '../../utils/services';
import { CARD_CLASS } from '../../utils/styles';
import PillToggle from '../common/PillToggle';
import SectionHeader from '../common/SectionHeader';
import StatCard from '../common/StatCard';

interface ServicePerformanceProps {
    items: ServiceItem[];
    selected: ServiceItem;
    detail?: ServiceDetail;
    isLoading: boolean;
    period: ServicePeriod;
    onPeriodChange: (period: ServicePeriod) => void;
    onSelect: (item: ServiceItem) => void;
}

const ServicePerformance = ({
    items,
    selected,
    detail,
    isLoading,
    period,
    onPeriodChange,
    onSelect,
}: ServicePerformanceProps) => (
    <Flex vertical gap={12}>
        <SectionHeader
            index={2}
            title="Service performance"
            info="Search for any service, plan or add-on to see who uses it, how its customer base is growing, and how its GMV is moving."
        />
        <Card className={CARD_CLASS}>
            <Flex vertical gap={16}>
                <ServiceSearchBox items={items} selected={selected} onSelect={onSelect} />
                <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
                    <Flex vertical align="start" gap={6}>
                        <TypographyText className="text-xl font-bold md:text-2xl">
                            {selected.name}
                        </TypographyText>
                        <Tag
                            bordered={false}
                            className="!m-0 !rounded-full !bg-brandColor/10 !px-2.5 !text-xs !font-medium !text-brandColor"
                        >
                            {selected.kind === 'plan' ? PLANS_GROUP_LABEL : selected.category} ·{' '}
                            {selected.typeLabel}
                        </Tag>
                    </Flex>
                    <PillToggle
                        options={PERIOD_OPTIONS}
                        value={period}
                        onChange={onPeriodChange}
                        tone="brand"
                    />
                </Flex>
            </Flex>
        </Card>
        <Row gutter={[16, 16]}>
            {detail
                ? buildServiceKpis(detail, period).map(item => (
                      <Col key={item.key} xs={24} sm={12} xl={6}>
                          <StatCard item={item} />
                      </Col>
                  ))
                : isLoading &&
                  SERVICE_KPI_KEYS.map(key => (
                      <Col key={key} xs={24} sm={12} xl={6}>
                          <Card className={CARD_CLASS}>
                              <Skeleton active title={false} paragraph={{ rows: 3 }} />
                          </Card>
                      </Col>
                  ))}
        </Row>
    </Flex>
);

export default ServicePerformance;
