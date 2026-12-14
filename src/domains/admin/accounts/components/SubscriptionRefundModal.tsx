import { useState } from 'react';

import { Alert, Button, Flex, Form, Typography } from 'antd';

import TextInput from '@components/atomic/inputs/TextInput';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';
import OtpModal from '@components/molecular/modals/OtpModal';
import { useAppSelector } from '@src/hooks/store';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import { sendRefundOtp, validateSubscriptionRefund } from '../api/subscriptionRefund';
import { subscriptionRefundSchema } from '../schema/subscriptionRefundSchema';
import { SubscriptionRefundPayload, SubscriptionRow } from '../types/subscriptionRefund';

type ModalProps = {
    open: boolean;
    handleCancel: () => void;
    data?: SubscriptionRow | null;
    handleRefund: (payload: SubscriptionRefundPayload) => Promise<boolean>;
};

const SubscriptionRefundModal = ({ open, handleCancel, data, handleRefund }: ModalProps) => {
    const amount = Number(data?.amount || 0);
    const isMandate = data?.subscriptionKind === 'MANDATE';
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const [formValues, setFormValues] = useState<{ refundAmount?: string }>({});
    const [otpEmail, setOtpEmail] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isOtpSending, setIsOtpSending] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [resetOtp, setResetOtp] = useState(false);

    return (
        <>
            <CustomModalWithForm
                isLoading={isSubmitting}
                modalTitle="Refund & Cancel Subscription"
                open={open}
                handleCancel={handleCancel}
                handleFormSubmit={async values => {
                    setFormValues(values);
                    setIsSubmitting(true);
                    const valid = await validateSubscriptionRefund({
                        userId: id,
                        userType: role,
                        subscriptionId: data?.subscriptionId,
                        corporateTxnId: data?.corporateTxnId,
                        refundAmount: values?.refundAmount,
                    });
                    if (!valid) {
                        setIsSubmitting(false);
                        return;
                    }
                    const resp = await sendRefundOtp({ userId: id, userType: role });
                    setIsSubmitting(false);
                    if (resp && resp.status) {
                        setOtpEmail(resp?.data?.email || '');
                        setIsOpen(true);
                    }
                }}
                initialValues={{ refundAmount: amount ? amount.toFixed(2) : '' }}
                validationSchema={() => subscriptionRefundSchema(amount.toFixed(2))}
            >
                {({ setFieldValue }) => (
                    <Flex vertical gap={12} className="w-full">
                        <Typography.Text type="secondary">
                            {data?.displayName || data?.packageName} — paid ₹{' '}
                            {formatNumberWithLocalString(amount)}. Refunding will immediately cancel
                            this subscription and downgrade the user to Basic.
                        </Typography.Text>
                        {isMandate && (
                            <Alert
                                type="info"
                                showIcon
                                message="Auto-renewal will be stopped and the Cashfree mandate cancelled."
                            />
                        )}
                        <Form layout="vertical">
                            <TextInput
                                name="refundAmount"
                                label="Refund Amount"
                                type="text"
                                placeholder="Please enter the refund amount"
                                isRequired
                                classes="rounded-sm"
                                allowTwoDecimalsOnly
                                suffix={
                                    <Button
                                        type="link"
                                        size="small"
                                        danger
                                        onClick={() =>
                                            setFieldValue('refundAmount', amount.toFixed(2))
                                        }
                                    >
                                        Max (₹ {amount.toFixed(2)})
                                    </Button>
                                }
                            />
                        </Form>
                    </Flex>
                )}
            </CustomModalWithForm>
            <OtpModal
                isOpen={isOpen}
                isLoading={isLoading}
                handleCancel={() => setIsOpen(false)}
                isOtpSending={isOtpSending}
                onResend={async () => {
                    setIsOtpSending(true);
                    const res = await sendRefundOtp({ userId: id, userType: role });
                    if (res && res.status) setOtpEmail(res?.data?.email || '');
                    setIsOtpSending(false);
                }}
                handleSubmit={async otp => {
                    if (!data) return;
                    setIsLoading(true);
                    const ok = await handleRefund({
                        subscriptionId: data.subscriptionId,
                        corporateTxnId: data.corporateTxnId,
                        refundAmount: formValues?.refundAmount,
                        otp,
                    });
                    if (!ok) {
                        setIsLoading(false);
                        return;
                    }
                    setIsOpen(false);
                    setResetOtp(!resetOtp);
                    setIsLoading(false);
                    handleCancel();
                }}
                title="Confirmation"
                resetOtp={resetOtp}
                description={otpEmail ? `OTP has been sent to ${otpEmail}` : undefined}
            />
        </>
    );
};

export default SubscriptionRefundModal;
