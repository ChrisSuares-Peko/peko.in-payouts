import { Card, Empty, Skeleton } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';

import AnalyticsPage from '../components/common/AnalyticsPage';
import AllServices from '../components/services/AllServices';
import { useServicesOverview } from '../hooks/useBusinessAnalytics';
import { ServiceKind } from '../types';
import { SERVICE_ANALYTICS_PATH } from '../utils/pages';
import { ServicesNavigationState, toServiceKind } from '../utils/services';
import { CARD_CLASS } from '../utils/styles';

const AllServicesAnalytics = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const { isLoading, data } = useServicesOverview();
    const list = toServiceKind(searchParams.get('list')) ?? 'service';

    const openOverview = (selection?: Record<string, string>, state?: ServicesNavigationState) =>
        navigate(
            {
                pathname: SERVICE_ANALYTICS_PATH,
                search: new URLSearchParams({ list, ...selection }).toString(),
            },
            { state }
        );

    const changeList = (next: ServiceKind) =>
        setSearchParams(
            params => {
                params.set('list', next);
                return params;
            },
            { replace: true }
        );

    return (
        <AnalyticsPage page="services" showTitle={false}>
            {isLoading && <Skeleton active paragraph={{ rows: 12 }} />}
            {!isLoading && !data && (
                <Card className={CARD_CLASS}>
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="Services could not be loaded right now"
                    />
                </Card>
            )}
            {data && (
                <AllServices
                    overview={data}
                    list={list}
                    onListChange={changeList}
                    onOpen={item =>
                        openOverview({ kind: item.kind, id: item.id }, { scrollToDetail: true })
                    }
                    onBack={() => openOverview()}
                />
            )}
        </AnalyticsPage>
    );
};

export default AllServicesAnalytics;
