import { useState } from 'react';

import { Button, Flex, Form, Tag, Typography } from 'antd';
import { Formik, FormikHelpers } from 'formik';

import PasswordInput from '@components/atomic/inputs/PasswordInput';
import TextInput from '@components/atomic/inputs/TextInput';
import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import { formatCompleteDate } from '@utils/dateFormat';

import KybSection from './KybSection';
import { API_KEY_MAX, paymentLinksKybCredentialsSchema } from '../../schema/paymentLinksKybSchema';
import {
    PaymentLinksKybCredentialValues,
    PaymentLinksKybCredentials,
} from '../../types/paymentLinksKyb';

interface KybCredentialsFormProps {
    credentials: PaymentLinksKybCredentials;
    canUpdate: boolean;
    editable: boolean;
    saving: boolean;
    disabled: boolean;
    onSave: (values: PaymentLinksKybCredentialValues) => Promise<boolean>;
}

const initialValues: PaymentLinksKybCredentialValues = { keyId: '', keySecret: '' };

type CredentialsHelpers = FormikHelpers<PaymentLinksKybCredentialValues>;

interface PendingReplacement {
    values: PaymentLinksKybCredentialValues;
    resetForm: CredentialsHelpers['resetForm'];
}

const KybCredentialsForm = ({
    credentials,
    canUpdate,
    editable,
    saving,
    disabled,
    onSave,
}: KybCredentialsFormProps) => {
    const [pendingReplacement, setPendingReplacement] = useState<PendingReplacement | null>(null);

    const save = async (
        values: PaymentLinksKybCredentialValues,
        resetForm: CredentialsHelpers['resetForm']
    ) => {
        if (await onSave(values)) resetForm();
    };

    const handleSubmit = async (
        values: PaymentLinksKybCredentialValues,
        { resetForm }: CredentialsHelpers
    ) => {
        if (credentials.configured) {
            setPendingReplacement({ values, resetForm });
            return;
        }
        await save(values, resetForm);
    };

    const handleConfirmReplacement = async () => {
        if (!pendingReplacement) return;
        await save(pendingReplacement.values, pendingReplacement.resetForm);
        setPendingReplacement(null);
    };

    return (
        <KybSection
            title="API keys"
            helper="The key ID and key secret from the corporate's own payment partner account. Their payment links are created with these keys."
        >
            {credentials.configured ? (
                <Flex vertical gap={4}>
                    <Flex align="center" gap={8} wrap>
                        <Tag bordered={false} color="success" className="!m-0 !rounded-full">
                            Configured
                        </Tag>
                        <Typography.Text className="font-mono text-sm">
                            {credentials.keyId}
                        </Typography.Text>
                    </Flex>
                    {credentials.updatedAt && (
                        <Typography.Text className="text-xs text-textGreyLight">
                            Last updated {formatCompleteDate(credentials.updatedAt)}
                        </Typography.Text>
                    )}
                </Flex>
            ) : (
                <Typography.Text className="text-sm text-textGreyLight">
                    No API keys added yet.
                </Typography.Text>
            )}
            {canUpdate && !editable && (
                <Typography.Text className="text-xs text-textGreyLight">
                    You can add API keys once the application is under review.
                </Typography.Text>
            )}
            {canUpdate && editable && (
                <Formik
                    initialValues={initialValues}
                    validationSchema={paymentLinksKybCredentialsSchema}
                    validateOnMount
                    onSubmit={handleSubmit}
                >
                    {({ submitForm, isValid }) => (
                        <Form layout="vertical" onFinish={submitForm}>
                            <TextInput
                                name="keyId"
                                type="text"
                                label="Key ID"
                                placeholder="Enter the key ID"
                                maxLength={API_KEY_MAX}
                                isRequired
                                isDisabled={disabled}
                            />
                            <PasswordInput
                                name="keySecret"
                                type="password"
                                label="Key secret"
                                placeholder="Enter the key secret"
                                maxLength={API_KEY_MAX}
                                isRequired
                                isDisabled={disabled}
                            />
                            <Flex justify="end">
                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    loading={saving}
                                    disabled={disabled || !isValid}
                                >
                                    {credentials.configured ? 'Replace keys' : 'Save keys'}
                                </Button>
                            </Flex>
                        </Form>
                    )}
                </Formik>
            )}
            <ConfirmationModal
                isOpen={pendingReplacement !== null}
                title="Replace this corporate's API keys?"
                description="Payment links created from now on use the new keys."
                okText="Replace"
                isLoading={saving}
                handleCancel={() => setPendingReplacement(null)}
                handleSubmit={handleConfirmReplacement}
            />
        </KybSection>
    );
};

export default KybCredentialsForm;
