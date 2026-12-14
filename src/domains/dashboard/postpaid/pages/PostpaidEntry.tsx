import { Button, Result, Skeleton } from 'antd';
import { Navigate, useNavigate } from 'react-router-dom';

import useServiceAccess from '@src/hooks/useSubscriptionCheck';
import { paths } from '@src/routes/paths';
import { accessKeys } from '@utils/accessKeys';

import usePostpaidApplication from '../hooks/usePostpaidApplication';
import usePostpaidWallet from '../hooks/usePostpaidWallet';
import { resolveEntryRoute } from '../utils/entry';

const PostpaidEntry = () => {
    const navigate = useNavigate();
    const application = usePostpaidApplication();
    const wallet = usePostpaidWallet();
    const onPlan = useServiceAccess(accessKeys.pekoPostpaid);

    if (application.isLoading || wallet.isLoading || onPlan === undefined)
        return <Skeleton active paragraph={{ rows: 6 }} />;
    if (application.loadFailed || wallet.loadFailed) {
        return (
            <Result
                status="warning"
                title="We couldn’t load your Postpaid details"
                extra={
                    <Button
                        type="primary"
                        onClick={() => {
                            application.refetch();
                            wallet.refetch();
                        }}
                    >
                        Try again
                    </Button>
                }
            />
        );
    }
    if (!wallet.wallet && !onPlan) {
        return (
            <Result
                status="info"
                title="Peko Postpaid isn’t included in your plan"
                subTitle="Move to a plan that includes Peko Postpaid to apply for a monthly credit limit."
                extra={
                    <Button type="primary" onClick={() => navigate(paths.dashboard.plans)}>
                        View plans
                    </Button>
                }
            />
        );
    }
    return <Navigate to={resolveEntryRoute(application.application, wallet.wallet)} replace />;
};

export default PostpaidEntry;
