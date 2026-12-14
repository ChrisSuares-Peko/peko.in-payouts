import { useEffect, useState } from 'react';

import { Button, Typography } from 'antd';

import CodeEntryForm from './CodeEntryForm';
import { StepCard, StepHeading } from './StepLayout';
import { CtrlPayOnboarding } from '../../hooks/useCtrlPayOnboarding';
import { OnboardingStatus } from '../../types/onboarding';
import { PHONE_OTP_COOLDOWN_SECONDS } from '../../utils/onboarding';

const { Text } = Typography;

const secondsUntil = (sentAt: string | null | undefined): number => {
    if (!sentAt) return 0;
    const elapsed = Math.floor((Date.now() - new Date(sentAt).getTime()) / 1000);
    return Math.max(0, PHONE_OTP_COOLDOWN_SECONDS - elapsed);
};

const useResendCooldown = (sentAt: string | null | undefined): number => {
    const [secondsLeft, setSecondsLeft] = useState(() => secondsUntil(sentAt));

    useEffect(() => {
        setSecondsLeft(secondsUntil(sentAt));
        const timer = window.setInterval(() => setSecondsLeft(secondsUntil(sentAt)), 1000);
        return () => window.clearInterval(timer);
    }, [sentAt]);

    return secondsLeft;
};

const attemptsMessage = (attemptsLeft: number | null): string | null => {
    if (attemptsLeft === null) return null;
    if (attemptsLeft === 0) return 'Maximum OTP attempts exceeded. Please request a new OTP.';
    return `Invalid OTP. ${attemptsLeft} ${attemptsLeft === 1 ? 'attempt' : 'attempts'} left.`;
};

interface VerifyPhoneStepProps {
    status: OnboardingStatus;
    isSaving: boolean;
    attemptsLeft?: number | null;
    actions: CtrlPayOnboarding['actions'];
}

const VerifyPhoneStep = ({
    status,
    isSaving,
    attemptsLeft = null,
    actions,
}: VerifyPhoneStepProps) => {
    const mobile = status.verificationMobile ?? 'the mobile number you gave';
    const cooldown = useResendCooldown(status.phoneOtpSentAt);

    return (
        <div className="flex flex-col gap-5">
            <StepHeading title="Verify your mobile number" />
            <StepCard>
                <Text className="block text-center text-sm text-textBody">
                    Your documents are submitted. Confirm your mobile number
                    {status.verificationMobile ? ` ${status.verificationMobile}` : ''} with a
                    one-time code to start the checks.
                </Text>
                {status.phoneOtpSentAt ? (
                    <CodeEntryForm
                        prompt={`Enter the 6-digit code sent to ${mobile}.`}
                        isSaving={isSaving}
                        resendLabel={cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                        resendDisabled={cooldown > 0}
                        error={attemptsMessage(attemptsLeft)}
                        onResend={actions.sendPhoneOtp}
                        onVerify={actions.verifyPhoneOtp}
                    />
                ) : (
                    <Button
                        type="primary"
                        loading={isSaving}
                        onClick={actions.sendPhoneOtp}
                        className="!h-12 w-full font-medium sm:w-64 sm:self-center"
                    >
                        Send code
                    </Button>
                )}
            </StepCard>
        </div>
    );
};

export default VerifyPhoneStep;
