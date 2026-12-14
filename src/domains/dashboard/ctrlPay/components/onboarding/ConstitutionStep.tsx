import { Button, Form, Typography } from 'antd';
import { Formik } from 'formik';

import RadioGroupInput from '@components/atomic/inputs/RadioGroupInput';

import { RequiredLabel, StepCard, StepHeading } from './StepLayout';
import { CtrlPayOnboarding } from '../../hooks/useCtrlPayOnboarding';
import { ConstitutionValues, constitutionSchema } from '../../schema/onboardingSchemas';
import { OnboardingStatus } from '../../types/onboarding';
import { constitutionChoicesOf } from '../../utils/onboarding';

const { Text } = Typography;

interface ConstitutionStepProps {
    status: OnboardingStatus;
    isSaving: boolean;
    actions: CtrlPayOnboarding['actions'];
    onBack: () => void;
}

const ConstitutionStep = ({ status, isSaving, actions, onBack }: ConstitutionStepProps) => {
    const options = constitutionChoicesOf(status).map(choice => ({
        label: choice.description,
        value: choice.code,
    }));

    return (
        <div className="flex flex-col gap-5">
            <StepHeading
                title="Confirm your business type"
                subtitle="We could not confirm your business type from the PAN automatically. Choose the one that matches your incorporation documents to continue."
                onBack={onBack}
            />
            <StepCard>
                <Formik<ConstitutionValues>
                    initialValues={{ constitutionCode: '' }}
                    validationSchema={constitutionSchema}
                    onSubmit={async values => {
                        await actions.submitConstitution(values.constitutionCode);
                    }}
                >
                    {({ submitForm }) => (
                        <Form
                            layout="vertical"
                            onFinish={submitForm}
                            className="flex flex-col gap-5"
                        >
                            <div className="flex flex-col gap-1.5">
                                <RequiredLabel label="Business type" />
                                <RadioGroupInput
                                    name="constitutionCode"
                                    options={options}
                                    classes="flex-col"
                                    formItemClass="!mb-0"
                                />
                            </div>
                            <Text className="text-xs text-textGreyLight">
                                The documents we ask for next depend on this, so pick the type shown
                                on your incorporation documents.
                            </Text>
                            <Button
                                type="primary"
                                htmlType="submit"
                                loading={isSaving}
                                className="!h-12 w-full font-medium sm:w-64 sm:self-center"
                            >
                                Continue
                            </Button>
                        </Form>
                    )}
                </Formik>
            </StepCard>
        </div>
    );
};

export default ConstitutionStep;
