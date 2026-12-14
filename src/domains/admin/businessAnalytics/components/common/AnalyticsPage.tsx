import { ReactNode } from 'react';

import { Flex, Skeleton, Typography } from 'antd';
import { Content } from 'antd/es/layout/layout';

import ServiceUnavailable from '@src/domains/failed/pages/ServiceUnavailable';

import { useAnalyticsPageAccess } from '../../hooks/useBusinessAnalytics';
import { AnalyticsPageKey } from '../../utils/pages';

interface AnalyticsPageProps {
    page: AnalyticsPageKey;
    showTitle?: boolean;
    children: ReactNode;
}

const AnalyticsPage = ({ page, showTitle = true, children }: AnalyticsPageProps) => {
    const { isLoading, pages } = useAnalyticsPageAccess();
    const current = pages.find(entry => entry.key === page);

    if (isLoading) return <Skeleton active paragraph={{ rows: 12 }} />;
    if (!current) return <ServiceUnavailable />;

    return (
        <Content>
            <Flex vertical gap={20}>
                {showTitle && (
                    <Typography.Title level={3} className="!mb-0">
                        {current.service}
                    </Typography.Title>
                )}
                {children}
            </Flex>
        </Content>
    );
};

export default AnalyticsPage;
