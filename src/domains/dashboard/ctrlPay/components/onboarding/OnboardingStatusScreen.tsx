import { ReactNode } from 'react';

import {
    CheckCircleFilled,
    ClockCircleFilled,
    LockFilled,
    MobileOutlined,
    PauseCircleFilled,
    StopFilled,
} from '@ant-design/icons';
import { Button, Typography } from 'antd';

import { cn } from '@domains/dashboard/corporateCards/utils/cn';

import MaskedUpiId from './MaskedUpiId';
import { CtrlPayOnboarding } from '../../hooks/useCtrlPayOnboarding';
import { OnboardingStatus } from '../../types/onboarding';
import { SUPPORT_CONTACT } from '../../utils/constants';
import { formatDate, formatTime } from '../../utils/format';
import { DEVICE_BINDING_STATUSES } from '../../utils/onboarding';
import AppStoreBadges from '../common/AppStoreBadges';

const { Title, Text } = Typography;

type StatusTone = 'success' | 'warning' | 'danger' | 'info';

const TONE_CLASS: Record<StatusTone, { text: string; dot: string; surface: string }> = {
    success: { text: 'text-success', dot: 'bg-success', surface: 'bg-success-surface' },
    warning: { text: 'text-warning', dot: 'bg-warning', surface: 'bg-warning-surface' },
    danger: { text: 'text-danger', dot: 'bg-danger', surface: 'bg-danger-surface' },
    info: { text: 'text-bgDodgerblue', dot: 'bg-bgDodgerblue', surface: 'bg-bgLightBlue' },
};

interface ReviewScreen {
    tone: StatusTone;
    icon: ReactNode;
    title: string;
    description: string;
    statusLabel: string;
    footer: ReactNode;
}

const Emphasis = ({ children }: { children: ReactNode }) => (
    <span className="font-medium text-textHeadings">{children}</span>
);

const SupportLine = () => (
    <>
        Need help? Call{' '}
        <a href={SUPPORT_CONTACT.phoneHref} className="font-medium !text-textHeadings">
            {SUPPORT_CONTACT.phone}
        </a>{' '}
        or write to{' '}
        <a href={`mailto:${SUPPORT_CONTACT.email}`} className="font-medium !text-textHeadings">
            {SUPPORT_CONTACT.email}
        </a>
        .
    </>
);

const IN_PROGRESS: ReviewScreen = {
    tone: 'warning',
    icon: <ClockCircleFilled />,
    title: 'Verification in progress',
    description:
        'CTRLPay is working on your application. This page updates on its own as it moves along.',
    statusLabel: 'In progress',
    footer: <SupportLine />,
};

const reviewScreenFor = (status: OnboardingStatus): ReviewScreen => {
    const code = status.application?.status;
    if (code && DEVICE_BINDING_STATUSES.includes(code)) {
        return {
            tone: 'info',
            icon: <MobileOutlined />,
            title: 'Install the app and bind your device',
            description:
                'Your wallet has been created. Sign in to the CTRLPay app on your phone and bind the device to activate it. This page updates on its own.',
            statusLabel: 'Device binding pending',
            footer: 'Until the device is bound the wallet has no UPI ID and cannot receive money.',
        };
    }
    switch (code) {
        case 'DOCUMENT_ANALYSIS_PENDING':
            return {
                tone: 'warning',
                icon: <ClockCircleFilled />,
                title: 'Checking your documents',
                description:
                    'Automated checks are running on the documents you uploaded. This usually takes a few minutes.',
                statusLabel: 'Checking',
                footer: 'This page updates on its own when the checks finish.',
            };
        case 'DOCUMENT_VERIFICATION_PENDING':
            return {
                tone: 'warning',
                icon: <ClockCircleFilled />,
                title: 'Verification in progress',
                description:
                    'The CTRLPay team is reviewing your application. You will get an email the moment there is an update.',
                statusLabel: 'Under review',
                footer: (
                    <>
                        Expected completion: <Emphasis>within 1 working day</Emphasis>
                    </>
                ),
            };
        case 'OSV_PENDING':
            return {
                tone: 'warning',
                icon: <ClockCircleFilled />,
                title: 'Verification visit arranged',
                description:
                    'A representative will visit your place of business to verify the documents in person. Keep the originals ready.',
                statusLabel: 'Visit pending',
                footer: 'The representative will contact you before the visit.',
            };
        case 'CONSTITUTION_TYPE_PENDING':
            return {
                tone: 'warning',
                icon: <PauseCircleFilled />,
                title: 'We need a little more information',
                description:
                    'We could not confirm your entity type automatically. Our team will get in touch to complete this step, and your application continues from there.',
                statusLabel: 'On hold',
                footer: <SupportLine />,
            };
        case 'SOFT_REJECT':
            return {
                tone: 'warning',
                icon: <PauseCircleFilled />,
                title: 'Your application is on hold',
                description:
                    'CTRLPay has paused this application for a cool-down period. It reopens on its own, so please check back later.',
                statusLabel: 'On hold',
                footer: <SupportLine />,
            };
        case 'DUPLICATE_PAN':
            return {
                tone: 'danger',
                icon: <StopFilled />,
                title: 'This PAN already has a wallet',
                description:
                    'A wallet is already registered against this business PAN. Sign in to CTRLPay with that account, or check the PAN if it was entered by mistake.',
                statusLabel: 'Stopped',
                footer: <SupportLine />,
            };
        case 'ACCOUNT_BLOCKED':
            return {
                tone: 'danger',
                icon: <LockFilled />,
                title: 'Your CTRLPay account is locked',
                description:
                    'It was locked after repeated failed attempts. Contact support to reactivate it.',
                statusLabel: 'Locked',
                footer: <SupportLine />,
            };
        case 'USER_BLOCKED':
            return {
                tone: 'danger',
                icon: <LockFilled />,
                title: 'Your CTRLPay access is blocked',
                description: 'Contact support to restore access to the wallet.',
                statusLabel: 'Blocked',
                footer: <SupportLine />,
            };
        case 'WALLET_CREATED':
            return {
                tone: 'success',
                icon: <CheckCircleFilled />,
                title: 'Your company wallet is live',
                description: `${
                    status.application?.customerName ?? 'Your business'
                } is verified and the wallet is bound to your phone. You can start loading funds.`,
                statusLabel: 'Live',
                footer: (
                    <>
                        Wallet issued by <Emphasis>Mswipe</Emphasis>
                    </>
                ),
            };
        default:
            return IN_PROGRESS;
    }
};

const SummaryCell = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="flex min-w-0 flex-col gap-1">
        <Text className="text-[10px] text-textBody sm:text-xs">{label}</Text>
        <div className="break-words text-xs font-medium text-textHeadings sm:text-sm">
            {children}
        </div>
    </div>
);

interface OnboardingStatusScreenProps {
    status: OnboardingStatus;
    isSaving: boolean;
    checkedAt: string | null;
    actions: CtrlPayOnboarding['actions'];
    onRevisitPan: () => void;
}

const OnboardingStatusScreen = ({
    status,
    isSaving,
    checkedAt,
    actions,
    onRevisitPan,
}: OnboardingStatusScreenProps) => {
    const screen = reviewScreenFor(status);
    const tone = TONE_CLASS[screen.tone];
    const code = status.application?.status;

    return (
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 py-4 text-center sm:gap-8 xl:py-8">
            <span
                className={cn(
                    'flex size-20 items-center justify-center rounded-full text-4xl sm:size-24 sm:text-5xl',
                    tone.surface,
                    tone.text
                )}
            >
                {screen.icon}
            </span>
            <div className="flex flex-col gap-2 sm:gap-3">
                <Title level={3} className="!mb-0 !text-xl !text-textHeadings sm:!text-2xl">
                    {screen.title}
                </Title>
                <Text className="text-sm text-textBody">{screen.description}</Text>
            </div>
            <div className="w-full overflow-hidden rounded-2xl border border-borderCard">
                <div className="grid grid-cols-1 gap-3 bg-listBg px-4 py-3 text-left sm:grid-cols-3 sm:px-6 sm:py-4">
                    <SummaryCell label="Current status">
                        <span className={cn('flex items-center gap-1.5', tone.text)}>
                            <span className={cn('size-1.5 shrink-0 rounded-full', tone.dot)} />
                            {screen.statusLabel}
                        </span>
                    </SummaryCell>
                    <SummaryCell label="Business">
                        {status.application?.customerName ?? '—'}
                    </SummaryCell>
                    <SummaryCell label="Last checked">
                        {checkedAt ? `${formatDate(checkedAt)}, ${formatTime(checkedAt)}` : '—'}
                    </SummaryCell>
                </div>
                <div className="break-words border-t border-borderCard px-4 py-3 text-xs text-textBody sm:py-4 sm:text-sm">
                    {screen.footer}
                </div>
            </div>
            {code && DEVICE_BINDING_STATUSES.includes(code) && (
                <div className="flex justify-center">
                    <AppStoreBadges />
                </div>
            )}
            {code === 'WALLET_CREATED' && status.vpa && <MaskedUpiId vpa={status.vpa} />}
            {code === 'WALLET_CREATED' && (
                <Button
                    type="primary"
                    loading={isSaving}
                    onClick={actions.enterDashboard}
                    className="!h-10 !px-6 font-medium sm:!h-12 sm:!px-8"
                >
                    Go to dashboard
                </Button>
            )}
            {code === 'DUPLICATE_PAN' && (
                <div className="flex flex-col items-center gap-3 sm:flex-row">
                    <Button
                        type="primary"
                        onClick={onRevisitPan}
                        className="!h-10 !px-6 font-medium sm:!h-12 sm:!px-8"
                    >
                        Check the PAN
                    </Button>
                    <Button
                        loading={isSaving}
                        onClick={actions.disconnect}
                        className="!h-10 !px-6 font-medium sm:!h-12 sm:!px-8"
                    >
                        Use a different CTRLPay account
                    </Button>
                </div>
            )}
        </div>
    );
};

export default OnboardingStatusScreen;
