import { Col, Flex, Row, Skeleton } from 'antd';

import PlansBySource from './PlansBySource';
import SalesPerformance from './SalesPerformance';
import SignupSources from './SignupSources';
import TopPerformers from './TopPerformers';
import { useGrowthAnalytics } from '../../hooks/useBusinessAnalytics';
import StatCard from '../common/StatCard';

const GrowthTab = () => {
    const { isLoading, data } = useGrowthAnalytics();

    if (isLoading || !data) return <Skeleton active paragraph={{ rows: 12 }} />;

    return (
        <Flex vertical gap={28}>
            <Row gutter={[16, 16]}>
                {data.kpis.map(item => (
                    <Col key={item.key} xs={24} sm={12} xl={6}>
                        <StatCard item={item} />
                    </Col>
                ))}
            </Row>
            <Row gutter={[16, 28]}>
                <Col xs={24} xl={14}>
                    <SignupSources sources={data.signupSources} />
                </Col>
                <Col xs={24} xl={10}>
                    <PlansBySource plans={data.plans} />
                </Col>
            </Row>
            <SalesPerformance />
            <TopPerformers partners={data.topPartners} resellers={data.topResellers} />
        </Flex>
    );
};

export default GrowthTab;
