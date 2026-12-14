import { useEffect, useState } from 'react';

import { Button, Flex, Result, Spin } from 'antd';

import KybReviewStatus from './KybReviewStatus';
import KybWizard from './KybWizard';
import type { KybOnboardingController } from '../../hooks/useKybOnboarding';
import PaymentLinkOnboarding from '../../pages/PaymentLinkOnboarding';
import type { KybStatus } from '../../types/kybTypes';

interface KybOnboardingProps {
    status: KybStatus;
    kyb: KybOnboardingController;
}

const TITLE = 'Payment Links';

const KybOnboarding = ({ status, kyb }: KybOnboardingProps) => {
    const [wizardOpen, setWizardOpen] = useState<boolean | null>(null);
    const { form, formLoading, formFailed, fetchForm } = kyb;
    const hasProgress =
        Object.values(status.details).some(Boolean) || Object.keys(status.documents).length > 0;
    const showWizard =
        status.editable && (wizardOpen ?? (status.status === 'PENDING' && hasProgress));

    useEffect(() => {
        if (showWizard && !form && !formLoading && !formFailed) {
            fetchForm();
        }
    }, [showWizard, form, formLoading, formFailed, fetchForm]);

    if (!status.editable) {
        return <KybReviewStatus status={status} />;
    }

    if (!showWizard) {
        if (status.status === 'REJECTED') {
            return <KybReviewStatus status={status} onResubmit={() => setWizardOpen(true)} />;
        }
        return <PaymentLinkOnboarding title={TITLE} onActivate={() => setWizardOpen(true)} />;
    }

    if (formFailed) {
        return (
            <Result
                status="warning"
                title="We could not load the onboarding form"
                subTitle="Please try again in a moment."
                extra={
                    <Button
                        onClick={fetchForm}
                        className="!h-10 !border-brandColor !px-6 !text-brandColor"
                    >
                        Try Again
                    </Button>
                }
            />
        );
    }

    if (!form) {
        return (
            <Flex justify="center" align="center" className="h-[50vh]">
                <Spin size="large" />
            </Flex>
        );
    }

    return <KybWizard status={status} form={form} kyb={kyb} onExit={() => setWizardOpen(false)} />;
};

export default KybOnboarding;
