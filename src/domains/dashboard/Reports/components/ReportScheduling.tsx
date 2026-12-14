import { memo, useMemo } from 'react';

import { InfoCircleOutlined } from '@ant-design/icons';
import { Col, Flex, Row, Skeleton, Typography } from 'antd';

import SchedulerCard from './SchedulerCard';
import { useGetShedulerData } from '../hooks/useGetShedulerData';
import { schedulerTitles } from '../utils/data';

const { Text } = Typography;

const ReportTab = () => {
    const { isLoading, scheduler, handleUpdateBtn } = useGetShedulerData();

    const skeletonItems = useMemo(
        () =>
            schedulerTitles.map((item, i) => (
                <Col xs={24} md={12} xl={12} xxl={8} key={i}>
                    <Skeleton active />
                </Col>
            )),
        []
    );

    const schedulerCards = useMemo(
        () =>
            scheduler
                ? Object.values(scheduler).map((item, i) => (
                      <Col xs={24} md={12} xl={12} xxl={8} key={i}>
                          <SchedulerCard
                              email={item.email}
                              title={item.title}
                              isActive={item.isActive}
                              scheduledTime={item.scheduledTime}
                              scheduledDay={item.title === 'Weekly Scheduler' && item.scheduledDay}
                              handleUpdateBtn={handleUpdateBtn}
                              key={i}
                          />
                      </Col>
                  ))
                : null,
        [scheduler, handleUpdateBtn]
    );

    const content = useMemo(
        () => (isLoading ? skeletonItems : schedulerCards),
        [isLoading, skeletonItems, schedulerCards]
    );

    return (
        <Flex vertical gap={20} className="sm:mt-4">
            <Flex vertical gap={4}>
                <Text className="text-base font-medium">Scheduled report emails</Text>
                <Text className="text-sm text-textGray">
                    Peko can email your transaction report as an Excel sheet on a schedule. Switch
                    on the schedules you want, choose when they go out and who receives them. All
                    times are Indian Standard Time.
                </Text>
            </Flex>
            <Flex gap={10} align="center" className="rounded-2xl bg-blue-50 px-4 py-3">
                <InfoCircleOutlined className="flex-shrink-0 text-blue-600" aria-hidden="true" />
                <Text className="text-sm text-textBody">
                    Each email carries an Excel sheet of every transaction in the period it covers.
                    When there were no transactions, you receive a short note saying so instead.
                </Text>
            </Flex>
            <Row gutter={isLoading ? [60, 100] : [20, 20]}>{content}</Row>
        </Flex>
    );
};

export default memo(ReportTab);
