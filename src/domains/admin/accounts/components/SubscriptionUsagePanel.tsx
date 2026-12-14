import { Card, Col, Empty, Flex, Progress, Row, Skeleton, Typography } from 'antd';

import { UsageRow } from '../types/subscriptionRefund';

type Props = {
    usage: UsageRow[];
    loading: boolean;
    corporateSelected: boolean;
};

const SubscriptionUsagePanel = ({ usage, loading, corporateSelected }: Props) => {
    if (!corporateSelected) {
        return null;
    }
    let content;
    if (loading) {
        content = <Skeleton active paragraph={{ rows: 2 }} className="mt-3" />;
    } else if (usage.length === 0) {
        content = (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No usage data available" />
        );
    } else {
        content = (
            <Row gutter={[16, 16]} className="mt-3">
                {usage.map(item => {
                    const limit = Number(item.maxLimit) || 0;
                    const used = item.used === null ? null : Number(item.used);
                    const percent =
                        used !== null && limit > 0
                            ? Math.min(100, Math.round((used / limit) * 100))
                            : 0;
                    return (
                        <Col xs={24} sm={12} md={8} key={item.accessKey}>
                            <Card size="small" className="h-full">
                                <Flex vertical gap={6}>
                                    <Typography.Text className="font-medium">
                                        {item.service}
                                    </Typography.Text>
                                    <Typography.Text type="secondary">
                                        {used !== null
                                            ? `${used} used of ${limit}`
                                            : `Limit: ${limit}`}
                                    </Typography.Text>
                                    {used !== null && limit > 0 && (
                                        <Progress
                                            percent={percent}
                                            size="small"
                                            status={percent >= 100 ? 'exception' : 'active'}
                                        />
                                    )}
                                </Flex>
                            </Card>
                        </Col>
                    );
                })}
            </Row>
        );
    }
    return (
        <Card size="small" className="mb-5">
            <Typography.Text className="text-base font-medium">Subscription Usage</Typography.Text>
            {content}
        </Card>
    );
};

export default SubscriptionUsagePanel;
