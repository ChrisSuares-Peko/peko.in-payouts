import { CheckCircleOutlined, ClockCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import { DetailStat, SectionCard } from '@components/molecular/postpaidUi';
import { paths } from '@src/routes/paths';

import { ApplicationStatus, PostpaidApplication } from '../../types';
import {
    PAYMENT_METHOD_LABELS,
    activatePath,
    formatDate,
    formatMoney,
} from '../../utils/applicationMeta';

const REVIEWING = {
    title: 'We’re reviewing your application',
    description:
        'Most reviews finish within a few working days. We’ll email you when there’s an update.',
};

export const STATUS_COPY: Record<
    Exclude<ApplicationStatus, 'draft'> | 'active',
    { title: string; description: string }
> = {
    submitted: REVIEWING,
    inReview: REVIEWING,
    infoRequested: {
        title: 'We need one more document',
        description:
            'Our team reviewed your application and needs the following before they can continue.',
    },
    approved: {
        title: 'Your Postpaid limit is ready',
        description:
            'Review your offer, choose how you will pay your bills and sign the agreement to start using Postpaid.',
    },
    active: {
        title: 'Peko Postpaid is active',
        description: 'Choose Peko Postpaid at checkout for eligible services.',
    },
    rejected: {
        title: 'We can’t offer Peko Postpaid right now',
        description: 'Your business doesn’t meet our requirements at the moment.',
    },
};

const copyKeyOf = (application: PostpaidApplication) => {
    if (application.status === 'draft') return 'submitted';
    if (application.status === 'approved' && application.account) return 'active';
    return application.status;
};

const iconOf = (status: ApplicationStatus) => {
    if (status === 'approved') return <CheckCircleOutlined className="text-statusSuccessText" />;
    if (status === 'rejected') return <CloseCircleOutlined className="text-inkMuted" />;
    return <ClockCircleOutlined className="text-brandColor" />;
};

const StatusCard = ({ application }: { application: PostpaidApplication }) => {
    const navigate = useNavigate();
    const copy = STATUS_COPY[copyKeyOf(application)];
    const reapplyNote =
        application.status === 'rejected' && application.reapplyFrom
            ? ` You can apply again from ${formatDate(application.reapplyFrom)}.`
            : '';
    const method = application.offer?.paymentMethod;
    const methodNote =
        application.account && method
            ? ` Bills are paid by ${PAYMENT_METHOD_LABELS[method].toLowerCase()}.`
            : '';
    const showOffer = application.status === 'approved' && application.offer;

    return (
        <SectionCard>
            <Flex vertical align="center" className="px-8 py-12 text-center">
                <Flex className="text-[56px] leading-none">{iconOf(application.status)}</Flex>
                <Typography.Title
                    level={3}
                    className="!mb-2 !mt-6 !text-2xl !font-normal !leading-8 !text-ink"
                >
                    {copy.title}
                </Typography.Title>
                <Typography.Text className="max-w-[560px] text-sm leading-[22px] text-inkMuted">
                    {copy.description}
                    {reapplyNote}
                    {methodNote}
                </Typography.Text>
                <Flex justify="center" gap={8} wrap className="mt-6">
                    {showOffer && !application.account && (
                        <Button
                            type="primary"
                            size="large"
                            onClick={() => navigate(activatePath())}
                        >
                            Review offer and sign
                        </Button>
                    )}
                    <Button onClick={() => navigate(paths.dashboard.home)}>Go to dashboard</Button>
                    {application.status === 'rejected' && (
                        <Button onClick={() => navigate(paths.dashboard.needHelp)}>
                            Contact support
                        </Button>
                    )}
                </Flex>
                {showOffer && (
                    <Flex className="mt-6">
                        <DetailStat
                            label="Credit limit"
                            value={formatMoney(application.offer?.creditLimit)}
                            size="lg"
                        />
                    </Flex>
                )}
            </Flex>
        </SectionCard>
    );
};

export default StatusCard;
