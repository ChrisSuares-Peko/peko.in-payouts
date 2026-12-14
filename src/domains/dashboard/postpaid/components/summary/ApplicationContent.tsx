import { FileTextOutlined, UploadOutlined } from '@ant-design/icons';
import { Flex, Typography } from 'antd';

import { paths } from '@src/routes/paths';

import SummaryActions from './SummaryActions';
import SummaryHead from './SummaryHead';
import { StepSegments } from './SummaryPieces';
import { PostpaidSummary, PostpaidSummaryApplication } from '../../types';
import {
    APPLICATION_STATUS_META,
    STAGE_STEPS,
    activatePath,
    applicationPath,
    formatDate,
    formatDateTime,
    formatMoney,
    stageIndexOf,
} from '../../utils/applicationMeta';
import { SUMMARY_COLORS, draftStepsOf } from '../../utils/summaryMeta';

type ApplicationContentProps = {
    summary: PostpaidSummary;
    application: PostpaidSummaryApplication;
    go: (path: string) => () => void;
};

const Title = ({ children }: { children: string }) => (
    <Typography.Text className="text-base font-semibold leading-6">{children}</Typography.Text>
);

const Body = ({ children }: { children: string }) => (
    <Typography.Text className="text-inkSoft">{children}</Typography.Text>
);

const InfoPanel = ({ application }: { application: PostpaidSummaryApplication }) => (
    <Flex
        vertical
        gap={6}
        className="rounded-xl border border-solid p-[14px]"
        style={{
            backgroundColor: SUMMARY_COLORS.warningPanel,
            borderColor: SUMMARY_COLORS.warningBorder,
        }}
    >
        <Flex align="center" gap={8}>
            <FileTextOutlined className="text-base text-statusWarningText" />
            <Typography.Text className="font-medium">{application.request?.title}</Typography.Text>
        </Flex>
        {application.request?.description && (
            <Typography.Text className="text-[13px] leading-[21px] text-inkSoft">
                {application.request.description}
            </Typography.Text>
        )}
        {application.openRequests > 1 && (
            <Typography.Text className="text-[13px] leading-[21px] text-inkSoft">
                {`+${application.openRequests - 1} more`}
            </Typography.Text>
        )}
    </Flex>
);

const ApplicationContent = ({ summary, application, go }: ApplicationContentProps) => {
    const meta = APPLICATION_STATUS_META[application.status];
    const head = <SummaryHead tone={meta.tone} label={meta.label} />;

    if (summary.state === 'draft') {
        const steps = draftStepsOf(application.nextStep);
        return (
            <>
                {head}
                <Title>Finish your application</Title>
                {steps && (
                    <StepSegments total={steps.total} done={steps.done} label={steps.label} />
                )}
                <Typography.Text className="text-xs leading-5 text-muted">
                    {`Draft saved ${formatDateTime(application.updatedAt)}`}
                </Typography.Text>
                <SummaryActions
                    main={{
                        label: 'Continue application',
                        kind: 'primary',
                        onClick: go(paths.dashboard.postpaid),
                    }}
                />
            </>
        );
    }

    if (summary.state === 'inReview') {
        const done = stageIndexOf(application.stage) + 1;
        return (
            <>
                {head}
                <Title>We’re reviewing your application</Title>
                <StepSegments
                    total={STAGE_STEPS.length}
                    done={done}
                    label={`Step ${done} of ${STAGE_STEPS.length} · Submitted ${formatDate(application.submittedAt)}`}
                />
                <Body>
                    Most reviews finish within a few working days. We’ll email you at every update.
                </Body>
                <SummaryActions
                    main={{ label: 'View application', onClick: go(applicationPath()) }}
                />
            </>
        );
    }

    if (summary.state === 'infoNeeded') {
        const many = application.openRequests > 1;
        return (
            <>
                {head}
                <Title>
                    {many
                        ? `We need ${application.openRequests} more documents`
                        : 'We need one more document'}
                </Title>
                <InfoPanel application={application} />
                <SummaryActions
                    main={{
                        label: many ? 'Upload documents' : 'Upload document',
                        kind: 'primary',
                        icon: <UploadOutlined />,
                        onClick: go(applicationPath()),
                    }}
                />
            </>
        );
    }

    return (
        <>
            {head}
            <Title>Your Postpaid limit is ready</Title>
            <Flex wrap align="baseline" className="gap-x-2 gap-y-0.5">
                <Typography.Text className="text-[28px] font-semibold leading-9">
                    {formatMoney(summary.offer?.creditLimit)}
                </Typography.Text>
                <Typography.Text className="text-inkSoft">credit limit</Typography.Text>
            </Flex>
            <Body>Choose how to pay your bills and accept the agreement to start using it.</Body>
            <SummaryActions
                main={{
                    label: 'Review offer and activate',
                    kind: 'primary',
                    large: true,
                    onClick: go(activatePath()),
                }}
            />
        </>
    );
};

export default ApplicationContent;
