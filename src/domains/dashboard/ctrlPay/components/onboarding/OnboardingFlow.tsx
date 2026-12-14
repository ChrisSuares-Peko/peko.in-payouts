import { useEffect, useState } from 'react';

import ConstitutionStep from './ConstitutionStep';
import DocumentsStep from './DocumentsStep';
import OnboardingLanding from './OnboardingLanding';
import OnboardingStatusScreen from './OnboardingStatusScreen';
import ProprietorOtpStep from './ProprietorOtpStep';
import SignInIntroModal from './SignInIntroModal';
import { OnboardingStepper } from './StepLayout';
import VerifyBusinessStep from './VerifyBusinessStep';
import VerifyPhoneStep from './VerifyPhoneStep';
import { CtrlPayOnboarding } from '../../hooks/useCtrlPayOnboarding';
import { OnboardingScreen, OnboardingStatus } from '../../types/onboarding';
import { canRevisitPan, stepIndexFor } from '../../utils/onboarding';
import IssuedByMswipe from '../common/IssuedByMswipe';

type FlowView = Exclude<OnboardingScreen, 'dashboard'>;

interface OnboardingFlowProps {
    status: OnboardingStatus;
    screen: FlowView;
    isSaving: boolean;
    checkedAt: string | null;
    phoneOtpAttemptsLeft?: number | null;
    actions: CtrlPayOnboarding['actions'];
}

const OnboardingFlow = ({
    status,
    screen,
    isSaving,
    checkedAt,
    phoneOtpAttemptsLeft = null,
    actions,
}: OnboardingFlowProps) => {
    const [showLanding, setShowLanding] = useState(false);
    const [revisitingPan, setRevisitingPan] = useState(false);
    const [explainingSignIn, setExplainingSignIn] = useState(false);
    const code = status.application?.status;
    const panView = revisitingPan && canRevisitPan(code);

    let view: FlowView = screen;
    if (panView) view = 'pan';
    else if (showLanding && (screen === 'pan' || screen === 'constitution')) view = 'landing';

    useEffect(() => {
        window.scrollTo(0, 0);
        document.getElementById('myContainer')?.scrollTo(0, 0);
    }, [view]);

    const handleGetStarted = () => {
        if (screen !== 'landing') setShowLanding(false);
        else if (status.reconnectRequired) actions.signIn();
        else setExplainingSignIn(true);
    };

    const panActions: CtrlPayOnboarding['actions'] = {
        ...actions,
        verifyPan: async (...args) => {
            const searched = await actions.verifyPan(...args);
            if (searched) setRevisitingPan(false);
            return searched;
        },
    };

    const renderStep = () => {
        if (view === 'constitution') {
            return (
                <ConstitutionStep
                    status={status}
                    isSaving={isSaving}
                    actions={actions}
                    onBack={() => setShowLanding(true)}
                />
            );
        }
        if (view === 'ckycOtp') {
            return (
                <ProprietorOtpStep
                    status={status}
                    isSaving={isSaving}
                    actions={actions}
                    onBack={() => setRevisitingPan(true)}
                />
            );
        }
        if (view === 'documents') {
            return (
                <DocumentsStep
                    status={status}
                    isSaving={isSaving}
                    actions={actions}
                    onBack={() => setRevisitingPan(true)}
                />
            );
        }
        if (code === 'VERIFY_PHONE' && !panView) {
            return (
                <VerifyPhoneStep
                    status={status}
                    isSaving={isSaving}
                    attemptsLeft={phoneOtpAttemptsLeft}
                    actions={actions}
                />
            );
        }
        return (
            <VerifyBusinessStep
                status={status}
                isSaving={isSaving}
                actions={panActions}
                onBack={() => (panView ? setRevisitingPan(false) : setShowLanding(true))}
            />
        );
    };

    return (
        <div className="flex flex-col gap-4 pb-4 xl:pb-8">
            <IssuedByMswipe align="end" />
            {view === 'landing' && (
                <>
                    <OnboardingLanding
                        isSaving={isSaving}
                        reconnectRequired={status.reconnectRequired}
                        onGetStarted={handleGetStarted}
                    />
                    <SignInIntroModal
                        open={explainingSignIn}
                        loading={isSaving}
                        onCancel={() => setExplainingSignIn(false)}
                        onContinue={actions.signIn}
                    />
                </>
            )}
            {view === 'review' && (
                <OnboardingStatusScreen
                    status={status}
                    isSaving={isSaving}
                    checkedAt={checkedAt}
                    actions={actions}
                    onRevisitPan={() => setRevisitingPan(true)}
                />
            )}
            {view !== 'landing' && view !== 'review' && (
                <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 sm:gap-6">
                    <OnboardingStepper current={stepIndexFor(view)} />
                    {renderStep()}
                </div>
            )}
        </div>
    );
};

export default OnboardingFlow;
