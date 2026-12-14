import { AppstoreOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Result, Row, Skeleton, Typography } from 'antd';

import NextUpTable from './NextUpTable';
import PortfolioCard from './PortfolioCard';
import SetupCard from './SetupCard';
import WaitingCards from './WaitingCards';
import { usePostpaidOverviewState } from '../../../hooks/postpaid/usePostpaidOverview';

const { Title, Text } = Typography;

const PostpaidOverview = () => {
    const state = usePostpaidOverviewState();
    const overview = state?.overview ?? null;
    const isLoading = state?.isLoading ?? true;

    return (
        <Flex vertical gap={20}>
            <Flex align="center" gap={12}>
                <Flex align="center" justify="center" className="size-10 rounded-xl bg-bgIconCard">
                    <AppstoreOutlined className="text-xl text-brandColor" />
                </Flex>
                <Flex vertical gap={2}>
                    <Title level={4} className="!mb-0">
                        Postpaid
                    </Title>
                    <Text className="text-sm text-textBody">
                        What’s waiting for you today, and how Postpaid accounts are doing.
                    </Text>
                </Flex>
            </Flex>
            {!overview && isLoading && <Skeleton active paragraph={{ rows: 8 }} />}
            {!overview && !isLoading && (
                <Result
                    status="warning"
                    title="The overview could not be loaded"
                    extra={
                        <Button type="primary" onClick={() => state?.refetch()}>
                            Try again
                        </Button>
                    }
                />
            )}
            {overview && (
                <>
                    <Flex vertical gap={8}>
                        <Text className="text-sm font-semibold text-textHeadings">
                            Waiting for you
                        </Text>
                        <WaitingCards counts={overview.counts} nextUp={overview.nextUp} />
                    </Flex>
                    <Row gutter={[16, 16]}>
                        <Col xs={24} xl={16}>
                            <NextUpTable entries={overview.nextUp} loading={isLoading} />
                        </Col>
                        <Col xs={24} xl={8}>
                            <Flex vertical gap={16}>
                                <SetupCard setup={overview.setup} />
                                <PortfolioCard
                                    portfolio={overview.portfolio}
                                    accounts={overview.counts.accounts}
                                />
                            </Flex>
                        </Col>
                    </Row>
                </>
            )}
        </Flex>
    );
};

export default PostpaidOverview;
