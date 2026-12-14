import { ReactNode } from 'react';

import { Steps, Typography } from 'antd';

import GoBackButton from '@domains/dashboard/corporateCards/components/common/GoBackButton';
import useScreenSize from '@src/hooks/useScreenSize';

import { ONBOARDING_STEPS } from '../../utils/onboarding';

const { Title, Text } = Typography;

export const OnboardingStepper = ({ current }: { current: number }) => {
    const { md } = useScreenSize();
    if (md) {
        return (
            <Steps
                size="small"
                current={current}
                items={ONBOARDING_STEPS.map(title => ({ title }))}
            />
        );
    }
    const next = ONBOARDING_STEPS[current + 1];
    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
                <Text className="text-xs font-medium text-textHeadings">
                    Step {current + 1} of {ONBOARDING_STEPS.length}: {ONBOARDING_STEPS[current]}
                </Text>
                <Text className="text-xs text-textGreyLight">
                    {next ? `Next: ${next}` : 'Last step'}
                </Text>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-listBg">
                <div
                    className="h-full rounded-full bg-brandColor transition-all"
                    style={{ width: `${((current + 1) / ONBOARDING_STEPS.length) * 100}%` }}
                />
            </div>
        </div>
    );
};

interface StepHeadingProps {
    title: string;
    subtitle?: string;
    onBack?: () => void;
}

export const StepHeading = ({ title, subtitle, onBack }: StepHeadingProps) => (
    <div className="flex flex-col gap-3">
        {onBack && <GoBackButton onClick={onBack} />}
        <div className="flex flex-col items-center gap-2 text-center sm:gap-3">
            <Text className="rounded-full bg-bgLightPink px-3 py-1 text-xs text-textLightRed sm:px-4 sm:py-1.5 sm:text-sm">
                Business verification
            </Text>
            <Title level={3} className="!mb-0 !text-xl !text-textHeadings sm:!text-2xl">
                {title}
            </Title>
            {subtitle && (
                <Text className="text-sm text-textBody sm:px-12 sm:text-base">{subtitle}</Text>
            )}
        </div>
    </div>
);

export const RequiredLabel = ({ label }: { label: string }) => (
    <Text className="text-sm font-medium text-textHeadings">
        {label}
        <span className="ml-0.5 text-errorTextRed">*</span>
    </Text>
);

export const StepCard = ({ children }: { children: ReactNode }) => (
    <div className="flex flex-col gap-5 rounded-2xl border border-borderCard bg-white p-4 sm:rounded-3xl sm:p-6 xl:p-8">
        {children}
    </div>
);
