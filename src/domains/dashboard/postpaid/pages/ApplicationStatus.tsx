import { Button, Flex, Result, Skeleton, Typography } from 'antd';
import { Navigate } from 'react-router-dom';

import { Note, SectionCard } from '@components/molecular/postpaidUi';

import ActivityTimeline from '../components/application/ActivityTimeline';
import ApplicationSummary from '../components/application/ApplicationSummary';
import InfoRequestsCard from '../components/application/InfoRequestsCard';
import StatusCard, { STATUS_COPY } from '../components/application/StatusCard';
import StatusHeader from '../components/application/StatusHeader';
import StatusSteps from '../components/application/StatusSteps';
import PostpaidPage from '../components/common/PostpaidPage';
import usePostpaidApplication from '../hooks/usePostpaidApplication';
import { resolveEntryRoute } from '../utils/entry';
import { dashboardPath } from '../utils/walletMeta';

const ApplicationStatus = () => {
    const { application, isLoading, loadFailed, refetch } = usePostpaidApplication({
        refetchOnFocus: true,
    });

    if (isLoading) return <Skeleton active paragraph={{ rows: 8 }} />;
    if (loadFailed) {
        return (
            <Result
                status="warning"
                title="We couldn’t load your application"
                extra={
                    <Button type="primary" onClick={refetch}>
                        Try again
                    </Button>
                }
            />
        );
    }
    if (!application || application.status === 'draft')
        return <Navigate to={resolveEntryRoute(application)} replace />;
    if (application.account) return <Navigate to={dashboardPath()} replace />;

    const infoRequested = application.status === 'infoRequested';
    const hasRequests = infoRequested && application.requests.length > 0;

    return (
        <PostpaidPage width="wide">
            <StatusHeader application={application} />
            <SectionCard>
                <StatusSteps
                    stage={application.stage}
                    submittedAt={application.submittedAt}
                    rejected={application.status === 'rejected'}
                />
            </SectionCard>
            <Flex gap={24} wrap align="start">
                <Flex vertical gap={24} className="min-w-0 flex-[999_1_560px]">
                    {infoRequested && (
                        <Note tone="warning" message={STATUS_COPY.infoRequested.title}>
                            <Typography.Text className="text-sm leading-[22px] text-ink">
                                {STATUS_COPY.infoRequested.description}
                            </Typography.Text>
                        </Note>
                    )}
                    {hasRequests ? (
                        <InfoRequestsCard application={application} onChanged={refetch} />
                    ) : (
                        <StatusCard application={application} />
                    )}
                </Flex>
                <Flex vertical gap={24} className="min-w-0 flex-[1_1_320px]">
                    <ActivityTimeline timeline={application.timeline} />
                    <ApplicationSummary application={application} />
                </Flex>
            </Flex>
        </PostpaidPage>
    );
};

export default ApplicationStatus;
