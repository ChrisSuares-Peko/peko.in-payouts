import { Button, Card, Empty, Skeleton } from 'antd';

import { useAppSelector } from '@src/hooks/store';
import useIsSystemAdmin from '@src/hooks/useIsSystemAdmin';

import AnalyticsPage from '../components/common/AnalyticsPage';
import ServiceCategories from '../components/settings/ServiceCategories';
import { useServiceCategories } from '../hooks/useBusinessAnalytics';
import { canUpdateAnalyticsPage } from '../utils/pages';
import { CARD_CLASS } from '../utils/styles';

const AnalyticsSettings = () => {
    const { services } = useAppSelector(state => state.reducer.services) ?? {};
    const isAdmin = useIsSystemAdmin();
    const canEdit = isAdmin || canUpdateAnalyticsPage(services?.data, 'settings');
    const { isLoading, data, hasFailed, retry, save } = useServiceCategories();

    return (
        <AnalyticsPage page="settings">
            {!data && isLoading && <Skeleton active paragraph={{ rows: 12 }} />}
            {hasFailed && (
                <Card className={CARD_CLASS}>
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="Service categories could not be loaded right now"
                    >
                        <Button onClick={retry}>Try again</Button>
                    </Empty>
                </Card>
            )}
            {data && <ServiceCategories data={data} canEdit={canEdit} onSave={save} />}
        </AnalyticsPage>
    );
};

export default AnalyticsSettings;
