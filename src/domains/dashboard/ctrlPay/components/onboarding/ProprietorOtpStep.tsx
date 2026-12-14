import { CheckCircleFilled } from '@ant-design/icons';
import { Button } from 'antd';

import CodeEntryForm from './CodeEntryForm';
import { StepCard, StepHeading } from './StepLayout';
import { CtrlPayOnboarding } from '../../hooks/useCtrlPayOnboarding';
import { OnboardingStatus } from '../../types/onboarding';

interface ProprietorOtpStepProps {
    status: OnboardingStatus;
    isSaving: boolean;
    actions: CtrlPayOnboarding['actions'];
    onBack: () => void;
}

const ProprietorOtpStep = ({ status, isSaving, actions, onBack }: ProprietorOtpStepProps) => {
    const { application } = status;
    const codeSent = application?.status !== 'CKYC_INITIATED';
    const expired = application?.status === 'CKYC_OTP_EXPIRED';
    const resendsLeft = status.ckycResendsLeft ?? 0;
    const details: [string, string | null | undefined][] = [
        ['Name as per PAN', application?.customerName],
        ['Entity type', application?.constitutionDescription],
    ];

    return (
        <div className="flex flex-col gap-5">
            <StepHeading
                title="Verify your identity"
                subtitle="Your PAN is registered to an individual, so the wallet opens as a sole proprietorship. Confirm it is you with the code sent to the mobile number on your KYC record."
                onBack={onBack}
            />
            <StepCard>
                <div className="flex items-start gap-3 rounded-xl border border-success-border bg-success-surface px-4 py-3">
                    <CheckCircleFilled className="mt-0.5 text-success" />
                    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs sm:text-sm">
                        {details.map(([label, value]) => (
                            <div key={label} className="contents">
                                <dt className="text-textBody">{label}</dt>
                                <dd className="m-0 font-medium text-textHeadings">
                                    {value ?? '—'}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
                {codeSent ? (
                    <CodeEntryForm
                        prompt="Enter the 6-digit code sent to the mobile number registered with your KYC record."
                        isSaving={isSaving}
                        resendLabel={resendsLeft > 0 ? 'Resend code' : 'No resends left'}
                        resendDisabled={resendsLeft === 0}
                        error={expired ? 'This code has expired. Request a new one.' : null}
                        onResend={actions.resendCkycOtp}
                        onVerify={actions.verifyCkycOtp}
                    />
                ) : (
                    <Button
                        type="primary"
                        loading={isSaving}
                        onClick={actions.sendCkycOtp}
                        className="!h-12 w-full font-medium sm:w-64 sm:self-center"
                    >
                        Send code
                    </Button>
                )}
            </StepCard>
        </div>
    );
};

export default ProprietorOtpStep;
