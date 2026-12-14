import { useState } from 'react';

import { CheckCircleFilled } from '@ant-design/icons';
import { Button, Form, Skeleton, Typography } from 'antd';
import { Formik } from 'formik';

import CheckboxInput from '@components/atomic/inputs/CheckboxInput';
import TextInput from '@components/atomic/inputs/TextInput';
import ConfirmActionModal from '@domains/dashboard/corporateCards/components/common/ConfirmActionModal';

import ConsentText from './ConsentText';
import { RequiredLabel, StepCard, StepHeading } from './StepLayout';
import { getConsent } from '../../api/onboardingApi';
import { CtrlPayOnboarding } from '../../hooks/useCtrlPayOnboarding';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import { PanCheckValues, panCheckSchema } from '../../schema/onboardingSchemas';
import { OnboardingConsent, OnboardingStatus } from '../../types/onboarding';

const { Text } = Typography;

interface PanFormProps {
    status: OnboardingStatus;
    consent: OnboardingConsent;
    isSaving: boolean;
    actions: CtrlPayOnboarding['actions'];
}

const PanForm = ({ status, consent, isSaving, actions }: PanFormProps) => {
    const consentLocked =
        status.application?.status !== 'EMAIL_ID_VERIFIED' && !consent.forceReConsent;

    return (
        <Formik<PanCheckValues>
            initialValues={{ mobile: status.defaultMobile ?? '', pan: '', consent: consentLocked }}
            validationSchema={panCheckSchema}
            onSubmit={async values => {
                await actions.verifyPan(values.pan, values.mobile, consent, !consentLocked);
            }}
        >
            {({ submitForm }) => (
                <Form layout="vertical" onFinish={submitForm} className="flex flex-col gap-5">
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <RequiredLabel label="Mobile number of the authorised person" />
                            <TextInput
                                name="mobile"
                                type="text"
                                placeholder="10-digit mobile number"
                                inputMode="numeric"
                                allowNumbersOnly
                                maxLength={10}
                                formItemClass="!mb-0"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <RequiredLabel label="Business PAN" />
                            <TextInput
                                name="pan"
                                type="text"
                                placeholder="AAACV1234K"
                                convertToUppercase
                                allowAlphabetsAndNumbersOnly
                                maxLength={10}
                                formItemClass="!mb-0"
                            />
                        </div>
                    </div>
                    <div className="flex flex-col gap-2">
                        <Text className="text-sm font-medium text-textHeadings">Consent</Text>
                        <ConsentText text={consent.text} />
                        <CheckboxInput name="consent" disabled={consentLocked}>
                            <Text className="text-xs text-textHeadings sm:text-sm">
                                I have read and agree to the consent above.
                            </Text>
                        </CheckboxInput>
                    </div>
                    <Button
                        type="primary"
                        htmlType="submit"
                        loading={isSaving}
                        className="!h-12 w-full font-medium sm:w-64 sm:self-center"
                    >
                        Proceed
                    </Button>
                </Form>
            )}
        </Formik>
    );
};

interface VerifyBusinessStepProps {
    status: OnboardingStatus;
    isSaving: boolean;
    actions: CtrlPayOnboarding['actions'];
    onBack: () => void;
}

const VerifyBusinessStep = ({ status, isSaving, actions, onBack }: VerifyBusinessStepProps) => {
    const {
        data: consent,
        isLoading: consentLoading,
        refresh: reloadConsent,
    } = useCtrlPayResource(getConsent);
    const [confirmingSwitch, setConfirmingSwitch] = useState(false);

    const switchAccount = async () => {
        await actions.disconnect();
        setConfirmingSwitch(false);
    };

    const renderForm = () => {
        if (consentLoading) return <Skeleton active paragraph={{ rows: 6 }} />;
        if (!consent) {
            return (
                <div className="flex flex-col items-center gap-3 py-6 text-center">
                    <Text className="text-sm text-textBody">
                        We could not load the consent text from CTRLPay.
                    </Text>
                    <Button onClick={reloadConsent} className="font-medium">
                        Try again
                    </Button>
                </div>
            );
        }
        return <PanForm status={status} consent={consent} isSaving={isSaving} actions={actions} />;
    };

    return (
        <div className="flex flex-col gap-5">
            <StepHeading
                title="Verify your business"
                subtitle="Confirm your business PAN and the mobile number of the person operating the wallet. We verify them for you."
                onBack={onBack}
            />
            <StepCard>
                <div className="flex flex-col gap-1.5">
                    <Text className="text-sm font-medium text-textHeadings">
                        CTRLPay account of the authorised person
                    </Text>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Text className="break-all text-sm text-textHeadings">
                            {status.account?.email ?? '—'}
                        </Text>
                        <Text className="flex items-center gap-1 text-xs font-medium text-success">
                            <CheckCircleFilled /> Signed in
                        </Text>
                        <Button
                            type="link"
                            size="small"
                            className="!h-auto !p-0 font-medium !text-textLightRed"
                            onClick={() => setConfirmingSwitch(true)}
                        >
                            Use a different account
                        </Button>
                    </div>
                </div>
                {renderForm()}
            </StepCard>
            <ConfirmActionModal
                open={confirmingSwitch}
                title="Use a different CTRLPay account?"
                description="You will be signed out of this CTRLPay account here. Sign in again with the email of the business's authorised person."
                confirmLabel="Sign out"
                loading={isSaving}
                onCancel={() => setConfirmingSwitch(false)}
                onConfirm={switchAccount}
            />
        </div>
    );
};

export default VerifyBusinessStep;
