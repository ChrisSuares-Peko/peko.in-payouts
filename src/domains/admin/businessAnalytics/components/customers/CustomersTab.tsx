import { Flex, Skeleton } from 'antd';

import ActiveCustomers from './ActiveCustomers';
import CancellationsFeedback from './CancellationsFeedback';
import KnowOurBusinesses from './KnowOurBusinesses';
import RenewalsChurn from './RenewalsChurn';
import { useCustomersAnalytics } from '../../hooks/useBusinessAnalytics';

const CustomersTab = () => {
    const { isLoading, data } = useCustomersAnalytics();

    if (isLoading || !data) return <Skeleton active paragraph={{ rows: 12 }} />;

    return (
        <Flex vertical gap={28}>
            <ActiveCustomers sources={data.sources} kpis={data.kpis} />
            <RenewalsChurn />
            <CancellationsFeedback
                reasons={data.cancellationReasons}
                timeBeforeLeaving={data.timeBeforeLeaving}
                averageRating={data.averageRating}
                support={data.support}
                supportIssues={data.supportIssues}
            />
            <KnowOurBusinesses
                profileGroups={data.profileGroups}
                segmentInsights={data.segmentInsights}
                segments={data.segments}
                completeness={data.completeness}
            />
        </Flex>
    );
};

export default CustomersTab;
