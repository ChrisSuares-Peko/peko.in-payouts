import { Button, Flex, Form, Modal, Typography } from 'antd';
import dayjs from 'dayjs';
import { Formik } from 'formik';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SwitchInput from '@components/atomic/inputs/SwitchInput';

import { updatePaymentLinkSchema } from '../schema/paymentLinkSchema';
import type {
    PaymentLinkV2,
    UpdatePaymentLinkFormState,
    UpdatePaymentLinkV2Values,
} from '../types/paymentLinkTypes';
import { getEarliestLinkExpiryDate, getLatestLinkExpiryDate, toLinkExpireBy } from '../utils/data';

interface UpdatePaymentLinkModalProps {
    open: boolean;
    link: PaymentLinkV2;
    isSubmitting: boolean;
    onCancel: () => void;
    onSubmit: (values: UpdatePaymentLinkV2Values) => void;
}

export const toUpdatePaymentLinkFormState = (link: PaymentLinkV2): UpdatePaymentLinkFormState => ({
    expiryDate: link.expiresAt ? dayjs(link.expiresAt).format('YYYY-MM-DD') : '',
    reminderEnable: Boolean(link.reminderEnable),
    acceptPartial: link.acceptPartial,
});

export const buildPaymentLinkUpdate = (
    initial: UpdatePaymentLinkFormState,
    values: UpdatePaymentLinkFormState
): UpdatePaymentLinkV2Values => ({
    ...(values.expiryDate && values.expiryDate !== initial.expiryDate
        ? { expireBy: toLinkExpireBy(values.expiryDate) }
        : {}),
    ...(values.reminderEnable !== initial.reminderEnable
        ? { reminderEnable: values.reminderEnable }
        : {}),
    ...(values.acceptPartial !== initial.acceptPartial
        ? { acceptPartial: values.acceptPartial }
        : {}),
});

const UpdatePaymentLinkModal = ({
    open,
    link,
    isSubmitting,
    onCancel,
    onSubmit,
}: UpdatePaymentLinkModalProps) => {
    const initialValues = toUpdatePaymentLinkFormState(link);
    const isStandard = link.type === 'standard';

    return (
        <Modal
            open={open}
            onCancel={onCancel}
            title="Update Payment Link"
            footer={null}
            destroyOnClose
            centered
        >
            <Formik
                initialValues={initialValues}
                validationSchema={updatePaymentLinkSchema}
                onSubmit={values => onSubmit(buildPaymentLinkUpdate(initialValues, values))}
            >
                {({ values, submitForm }) => {
                    const hasChanges =
                        Object.keys(buildPaymentLinkUpdate(initialValues, values)).length > 0;

                    return (
                        <Form layout="vertical" onFinish={submitForm} className="mt-4">
                            <DatePickerInput
                                name="expiryDate"
                                size="large"
                                label="Link Expiry Date"
                                placeholder="Select the last day the link can be paid"
                                minDate={getEarliestLinkExpiryDate()}
                                maxDate={getLatestLinkExpiryDate(link.createdAt)}
                                allowClear={false}
                                classes="w-full"
                            />

                            <Flex vertical gap={16} className="mb-6">
                                <SwitchInput name="reminderEnable" label="Send payment reminders" />
                                {isStandard && (
                                    <Flex vertical gap={4}>
                                        <SwitchInput
                                            name="acceptPartial"
                                            label="Accept partial payments"
                                            isDisabled={link.status === 'PARTIALLY_PAID'}
                                        />
                                        {link.status === 'PARTIALLY_PAID' && (
                                            <Typography.Text type="secondary" className="text-xs">
                                                Partial payments cannot be turned off after the
                                                customer has paid part of the amount.
                                            </Typography.Text>
                                        )}
                                    </Flex>
                                )}
                            </Flex>

                            <Flex gap={12} justify="flex-end">
                                <Button size="large" onClick={onCancel} disabled={isSubmitting}>
                                    Cancel
                                </Button>
                                <Button
                                    type="primary"
                                    size="large"
                                    htmlType="submit"
                                    loading={isSubmitting}
                                    disabled={!hasChanges}
                                >
                                    Save Changes
                                </Button>
                            </Flex>
                        </Form>
                    );
                }}
            </Formik>
        </Modal>
    );
};

export default UpdatePaymentLinkModal;
