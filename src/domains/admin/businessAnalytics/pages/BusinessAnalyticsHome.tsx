import { Col, Flex, Grid, Row, Skeleton } from 'antd';
import { Content } from 'antd/es/layout/layout';

import Card from '@src/domains/admin/components/Card';
import ServiceUnavailable from '@src/domains/failed/pages/ServiceUnavailable';

import AnalyticsSettingsIcon from '../assets/AnalyticsSettings.svg';
import CustomersAnalyticsIcon from '../assets/CustomersAnalytics.svg';
import GrowthAnalyticsIcon from '../assets/GrowthAnalytics.svg';
import ServiceAnalyticsIcon from '../assets/ServiceAnalytics.svg';
import { useAnalyticsPageAccess } from '../hooks/useBusinessAnalytics';
import { ANALYTICS_PAGES_GROUP, AnalyticsPageKey } from '../utils/pages';

const PAGE_ICONS: Record<AnalyticsPageKey, string> = {
    growth: GrowthAnalyticsIcon,
    customers: CustomersAnalyticsIcon,
    services: ServiceAnalyticsIcon,
    settings: AnalyticsSettingsIcon,
};

const BusinessAnalyticsHome = () => {
    const { isLoading, pages } = useAnalyticsPageAccess();
    const screens = Grid.useBreakpoint();

    if (isLoading) return <Skeleton active paragraph={{ rows: 4 }} />;
    if (!pages.length) return <ServiceUnavailable />;

    return (
        <Content className="px-0">
            <Flex className="mb-[2rem] px-0 text-[1.25rem] font-medium md:px-5">
                {ANALYTICS_PAGES_GROUP}
            </Flex>
            <Row gutter={screens.xs ? [20, 20] : [20, 40]}>
                {pages.map(page => (
                    <Col key={page.key} xs={6} sm={6} md={4} lg={6} xl={4} xxl={3}>
                        <Card icon={PAGE_ICONS[page.key]} title={page.service} path={page.path} />
                    </Col>
                ))}
            </Row>
        </Content>
    );
};

export default BusinessAnalyticsHome;
