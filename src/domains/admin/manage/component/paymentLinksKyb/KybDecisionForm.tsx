import { useState } from 'react';

import { Alert, Button, Flex, Form, Typography } from 'antd';
import { Formik } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';

import KybSection from './KybSection';
import { kybStatusMeta } from './statusMeta';
import {
    REJECTION_REASON_MAX,
    paymentLinksKybDecisionSchema,
} from '../../schema/paymentLinksKybSchema';
import {
    PaymentLinksKybDecision,
    PaymentLinksKybDecisionValues,
    PaymentLinksKybDetail,
    PaymentLinksKybStatus,
} from '../../types/paymentLinksKyb';

interface KybDecisionFormProps {
    application: PaymentLinksKybDetail;
    saving: boolean;
    disabled: boolean;
    onDecide: (status: PaymentLinksKybDecision, rejectionReason: string) => Promise<boolean>;
}

interface PendingDecision {
    status: PaymentLinksKybDecision;
    rejectionReason: string;
}

const confirmationFor = (from: PaymentLinksKybStatus, to: PaymentLinksKybDecision) => {
    if (to === 'UNDER_REVIEW') {
        return {
            title: 'Send this application to the payment partner?',
            description:
                "The corporate's documents are emailed to the payment partner so they can onboard the corporate. The corporate is not emailed.",
            okText: 'Send',
        };
    }
    if (to === 'VERIFIED') {
        return {
            title: 'Verify this business?',
            description:
                'The corporate can create payment links straight away. They are told by email.',
            okText: 'Verify',
        };
    }
    if (from === 'VERIFIED') {
        return {
            title: "Revoke this business's verification?",
            description:
                'The corporate cannot use Payment Links until they are verified again. They are emailed your reason.',
            okText: 'Revoke',
        };
    }
    return {
        title: 'Reject this application?',
        description:
            'The corporate is emailed your reason and can upload new documents and submit again.',
        okText: 'Reject',
    };
};

const initialValues: PaymentLinksKybDecisionValues = { status: '', rejectionReason: '' };

const KybDecisionForm = ({ application, saving, disabled, onDecide }: KybDecisionFormProps) => {
    const [pending, setPending] = useState<PendingDecision | null>(null);

    if (!application.allowedStatuses.length) {
        return (
            <KybSection title="Decision">
                <Typography.Text className="text-sm text-textGreyLight">
                    {application.status === 'REJECTED'
                        ? 'Nothing to decide until the corporate submits their documents again.'
                        : 'Nothing to decide until the corporate submits their documents.'}
                </Typography.Text>
            </KybSection>
        );
    }

    const options = application.allowedStatuses.map(status => ({
        value: status,
        label: kybStatusMeta(status).label,
    }));
    const confirmation = pending ? confirmationFor(application.status, pending.status) : null;

    const handleSubmit = ({ status, rejectionReason }: PaymentLinksKybDecisionValues) => {
        if (status) setPending({ status, rejectionReason });
    };

    const handleConfirm = async () => {
        if (!pending) return;
        await onDecide(pending.status, pending.rejectionReason);
        setPending(null);
    };

    return (
        <KybSection title="Decision">
            <Formik
                key={application.status}
                initialValues={initialValues}
                validationSchema={paymentLinksKybDecisionSchema}
                validateOnMount
                onSubmit={handleSubmit}
            >
                {({ submitForm, isValid, values }) => {
                    const needsKeys =
                        values.status === 'VERIFIED' && !application.credentials.configured;
                    return (
                        <Form layout="vertical" onFinish={submitForm}>
                            <SelectInput
                                name="status"
                                label="New status"
                                placeholder="Select a status"
                                options={options}
                                isRequired
                                isDisabled={disabled}
                            />
                            {values.status === 'REJECTED' && (
                                <TextAreaInput
                                    name="rejectionReason"
                                    label="Reason"
                                    placeholder="Tell the corporate what to fix. They see this in the email and on their verification screen."
                                    maxLength={REJECTION_REASON_MAX}
                                    showCount
                                    isRequired
                                    isDisabled={disabled}
                                />
                            )}
                            {needsKeys && (
                                <Alert
                                    type="warning"
                                    showIcon
                                    className="mb-4"
                                    message="Add the corporate's API keys before you verify the business."
                                />
                            )}
                            <Flex justify="end">
                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    loading={saving}
                                    disabled={disabled || !isValid || needsKeys}
                                >
                                    Update status
                                </Button>
                            </Flex>
                        </Form>
                    );
                }}
            </Formik>
            {confirmation && (
                <ConfirmationModal
                    isOpen
                    title={confirmation.title}
                    description={confirmation.description}
                    okText={confirmation.okText}
                    isLoading={saving}
                    handleCancel={() => setPending(null)}
                    handleSubmit={handleConfirm}
                />
            )}
        </KybSection>
    );
};

export default KybDecisionForm;
