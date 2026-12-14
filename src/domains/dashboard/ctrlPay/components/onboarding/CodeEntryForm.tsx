import { Button, Form, Typography } from 'antd';
import { Formik } from 'formik';

import OtpCodeField from './OtpCodeField';
import { OtpValues, otpSchema } from '../../schema/onboardingSchemas';

const { Text } = Typography;

interface CodeEntryFormProps {
    prompt: string;
    isSaving: boolean;
    resendLabel?: string;
    resendDisabled?: boolean;
    error?: string | null;
    onResend: () => void;
    onVerify: (otp: string) => Promise<boolean>;
}

const CodeEntryForm = ({
    prompt,
    isSaving,
    resendLabel = 'Resend code',
    resendDisabled = false,
    error,
    onResend,
    onVerify,
}: CodeEntryFormProps) => (
    <Formik<OtpValues>
        initialValues={{ otp: '' }}
        validationSchema={otpSchema}
        validateOnMount
        onSubmit={async (values, { resetForm }) => {
            if (!(await onVerify(values.otp))) resetForm();
        }}
    >
        {({ isValid, submitForm }) => (
            <Form layout="vertical" onFinish={submitForm} className="flex flex-col gap-3">
                <Text className="text-sm text-textBody">{prompt}</Text>
                <OtpCodeField name="otp" autoFocus />
                {error && <Text className="text-sm font-medium text-danger">{error}</Text>}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <Button
                        type="link"
                        size="small"
                        className="self-start !px-0 font-medium !text-textLightRed"
                        disabled={isSaving || resendDisabled}
                        onClick={onResend}
                    >
                        {resendLabel}
                    </Button>
                    <Button
                        type="primary"
                        htmlType="submit"
                        loading={isSaving}
                        disabled={!isValid}
                        className="!h-11 w-full font-medium sm:w-48"
                    >
                        Verify
                    </Button>
                </div>
            </Form>
        )}
    </Formik>
);

export default CodeEntryForm;
