import { Button, Card, Empty, Skeleton } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';

import AnalyticsPage from '../components/common/AnalyticsPage';
import AllCustomers from '../components/services/AllCustomers';
import { useServiceCustomers } from '../hooks/useBusinessAnalytics';
import { SERVICE_ANALYTICS_PATH } from '../utils/pages';
import { ServicesNavigationState, toServiceKind, toServicePeriod } from '../utils/services';
import { CARD_CLASS } from '../utils/styles';

const AllCustomersAnalytics = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const list = toServiceKind(searchParams.get('list')) ?? 'service';
    const id = searchParams.get('id') || undefined;
    const period = toServicePeriod(searchParams.get('period')) ?? 'month';
    const { isLoading, data, hasFailed, retry } = useServiceCustomers(id, period, true);

    const backToOverview = () => {
        const search = new URLSearchParams({ list, period });
        if (id) {
            search.set('kind', 'service');
            search.set('id', id);
        }
        const state: ServicesNavigationState = { scrollToDetail: true };
        navigate({ pathname: SERVICE_ANALYTICS_PATH, search: search.toString() }, { state });
    };

    return (
        <AnalyticsPage page="services" showTitle={false}>
            {!data && isLoading && <Skeleton active paragraph={{ rows: 12 }} />}
            {(hasFailed || !id) && (
                <Card className={CARD_CLASS}>
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="Customers could not be loaded right now"
                    >
                        <Button onClick={id ? retry : backToOverview}>
                            {id ? 'Try again' : 'Back to services overview'}
                        </Button>
                    </Empty>
                </Card>
            )}
            {data && (
                <AllCustomers
                    customers={data}
                    period={period}
                    isLoading={isLoading}
                    onBack={backToOverview}
                />
            )}
        </AnalyticsPage>
    );
};

export default AllCustomersAnalytics;
