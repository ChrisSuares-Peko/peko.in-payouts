import type { ReactNode } from 'react';

import { CloseCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { Button, Col, Flex, Row, Typography } from 'antd';

import SuccessCheck from '@domains/dashboard/corporateCards/components/common/SuccessCheck';
import { formattedDateTime } from '@utils/dateFormat';

import type { KybStatus } from '../../types/kybTypes';

type ReviewState = 'SUBMITTED' | 'UNDER_REVIEW' | 'REJECTED';

interface ReviewScreen {
    icon: ReactNode;
    title: string;
    description: string;
    statusLabel: string;
    statusClassName: string;
    dotClassName: string;
}

interface KybReviewStatusProps {
    status: KybStatus;
    onResubmit?: () => void;
}

const EXPECTED_COMPLETION = 'Within 24 hours';
const NO_REASON = 'Please review your details and documents, then submit them again.';

const SCREENS: Record<ReviewState, ReviewScreen> = {
    SUBMITTED: {
        icon: <SuccessCheck />,
        title: 'KYB Submitted Successfully',
        description:
            'Thank you for submitting your business details and documents. Our team will review them and activate Payment Links once your KYB is approved.',
        statusLabel: 'Submitted',
        statusClassName: 'text-textOrange',
        dotClassName: 'bg-textOrange',
    },
    UNDER_REVIEW: {
        icon: (
            <Flex
                align="center"
                justify="center"
                className="size-20 rounded-full bg-orange-100 sm:size-24"
            >
                <Flex
                    align="center"
                    justify="center"
                    className="size-14 rounded-full bg-orange-200 sm:size-16"
                >
                    <ExclamationCircleFilled className="text-4xl text-textOrange sm:text-5xl" />
                </Flex>
            </Flex>
        ),
        title: 'KYB Under Review',
        description:
            'Our team is verifying your business details and documents. Payment Links will be activated automatically once your KYB is approved.',
        statusLabel: 'Under review',
        statusClassName: 'text-textOrange',
        dotClassName: 'bg-textOrange',
    },
    REJECTED: {
        icon: (
            <Flex
                align="center"
                justify="center"
                className="size-20 rounded-full bg-bgLightPink/30 sm:size-28"
            >
                <Flex
                    align="center"
                    justify="center"
                    className="size-14 rounded-full bg-bgLightPink/60 sm:size-20"
                >
                    <CloseCircleFilled className="text-4xl text-textLightRed sm:text-5xl" />
                </Flex>
            </Flex>
        ),
        title: 'KYB Verification Failed',
        description:
            'Your KYB verification was unsuccessful. Please review the reason below, then update your details and resubmit.',
        statusLabel: 'Rejected',
        statusClassName: 'text-errorTextRed',
        dotClassName: 'bg-errorTextRed',
    },
};

const reviewStateOf = (status: KybStatus['status']): ReviewState =>
    status === 'SUBMITTED' || status === 'REJECTED' ? status : 'UNDER_REVIEW';

const lastUpdatedOf = ({ status, submittedAt, reviewedAt }: KybStatus) => {
    const value = status === 'SUBMITTED' ? submittedAt : (reviewedAt ?? submittedAt);
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? formattedDateTime(date) : '—';
};

const InfoCell = ({ label, children }: { label: string; children: ReactNode }) => (
    <Col xs={24} sm={8}>
        <Flex vertical gap={4}>
            <Typography.Text className="text-[10px] text-textBody sm:text-xs">
                {label}
            </Typography.Text>
            {children}
        </Flex>
    </Col>
);

const KybReviewStatus = ({ status, onResubmit }: KybReviewStatusProps) => {
    const state = reviewStateOf(status.status);
    const screen = SCREENS[state];
    const valueClassName = 'break-words text-xs font-medium text-textHeadings sm:text-sm';

    return (
        <Flex vertical className="w-full px-1 pb-6 pt-1 sm:px-4 sm:pb-10 sm:pt-2">
            <Flex
                vertical
                align="center"
                className="mx-auto w-full max-w-3xl gap-5 py-4 text-center sm:gap-8 xl:py-8"
            >
                {screen.icon}

                <Flex vertical className="gap-2 sm:gap-3">
                    <Typography.Title
                        level={3}
                        className="!mb-0 !text-xl !text-textHeadings sm:!text-2xl"
                    >
                        {screen.title}
                    </Typography.Title>
                    <Typography.Text className="text-sm text-textBody">
                        {screen.description}
                    </Typography.Text>
                </Flex>

                <Flex
                    vertical
                    className="w-full overflow-hidden rounded-2xl border border-borderCard"
                >
                    <Flex vertical className="bg-bgGray px-4 py-3 text-left sm:px-6 sm:py-4">
                        <Row gutter={[16, 12]}>
                            <InfoCell label="Current Status">
                                <Flex
                                    align="center"
                                    gap={6}
                                    className={`text-xs font-medium sm:text-sm ${screen.statusClassName}`}
                                >
                                    <span
                                        aria-hidden
                                        className={`size-1.5 shrink-0 rounded-full ${screen.dotClassName}`}
                                    />
                                    {screen.statusLabel}
                                </Flex>
                            </InfoCell>
                            <InfoCell label="Ref ID">
                                <Typography.Text className={valueClassName}>
                                    {status.kybReference ?? '—'}
                                </Typography.Text>
                            </InfoCell>
                            <InfoCell label="Last Updated">
                                <Typography.Text className={valueClassName}>
                                    {lastUpdatedOf(status)}
                                </Typography.Text>
                            </InfoCell>
                        </Row>
                    </Flex>
                    {state === 'REJECTED' ? (
                        <Typography.Text className="whitespace-pre-line break-words border-t border-borderCard px-4 py-3 text-center text-[10px] font-semibold text-textHeadings sm:py-4 sm:text-xs">
                            Reason: {status.rejectionReason || NO_REASON}
                        </Typography.Text>
                    ) : (
                        <Typography.Text className="border-t border-borderCard px-4 py-3 text-center text-xs text-textBody sm:py-4 sm:text-sm">
                            Expected completion:{' '}
                            <Typography.Text strong className="text-textHeadings">
                                {EXPECTED_COMPLETION}
                            </Typography.Text>
                        </Typography.Text>
                    )}
                </Flex>

                {state === 'REJECTED' && onResubmit && (
                    <Button
                        type="primary"
                        danger
                        onClick={onResubmit}
                        className="!h-10 !px-8 text-sm font-medium sm:!h-12 sm:!px-10 sm:text-base"
                    >
                        Resubmit KYB
                    </Button>
                )}
            </Flex>
        </Flex>
    );
};

export default KybReviewStatus;
