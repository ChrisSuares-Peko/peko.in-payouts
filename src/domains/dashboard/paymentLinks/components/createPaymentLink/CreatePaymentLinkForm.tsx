import { Button, Flex, Form, Typography } from 'antd';
import { Formik } from 'formik';

import CheckboxInput from '@components/atomic/inputs/CheckboxInput';
import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SwitchInput from '@components/atomic/inputs/SwitchInput';
import TextInput from '@components/atomic/inputs/TextInput';

import type { FormState } from './CreatePaymentLinkModal.types';
import {
    createPaymentLinkSchema,
    createStandardPaymentLinkSchema,
} from '../../schema/paymentLinkSchema';
import type { PaymentLinkType } from '../../types/paymentLinkTypes';
import { getEarliestLinkExpiryDate, getLatestLinkExpiryDate } from '../../utils/data';

interface CreatePaymentLinkFormProps {
    loading: boolean;
    linkType: PaymentLinkType;
    onCancel: () => void;
    onSubmit: (values: FormState) => void;
    initialValues: FormState;
}

const CreatePaymentLinkForm = ({
    loading,
    linkType,
    onCancel,
    onSubmit,
    initialValues,
}: CreatePaymentLinkFormProps) => {
    const isStandard = linkType === 'standard';

    return (
        <Formik
            initialValues={initialValues}
            validationSchema={
                isStandard ? createStandardPaymentLinkSchema : createPaymentLinkSchema
            }
            onSubmit={onSubmit}
            enableReinitialize
        >
            {({ handleSubmit, values }) => (
                <Form layout="vertical">
                    <TextInput
                        name="amount"
                        type="text"
                        size="large"
                        isRequired
                        label="Amount"
                        placeholder="Enter amount"
                        allowTwoDecimalsOnly
                        inputMode="decimal"
                    />

                    <TextInput
                        name="customerPhone"
                        type="text"
                        size="large"
                        isRequired
                        label="Customer Phone"
                        placeholder="Enter 10-digit customer phone"
                        allowNumbersOnly
                        maxLength={10}
                        inputMode="numeric"
                    />

                    <TextInput
                        name="customerName"
                        type="text"
                        size="large"
                        label="Customer Name (Optional)"
                        placeholder="Enter Customer Name (Optional)"
                    />

                    <TextInput
                        name="customerEmail"
                        type="text"
                        size="large"
                        label={
                            isStandard && values.notifyEmail
                                ? 'Customer Email'
                                : 'Customer Email (Optional)'
                        }
                        isRequired={isStandard && values.notifyEmail}
                        placeholder="Enter Customer Email (Optional)"
                        inputMode="email"
                    />

                    <TextInput
                        name="purposeMessage"
                        type="text"
                        size="large"
                        label="Payment Purpose (Optional)"
                        allowAlphabetsAndSpaceOnly
                        placeholder="e.g. Invoice payment, Service fee"
                    />

                    {isStandard && (
                        <>
                            <DatePickerInput
                                name="expiryDate"
                                size="large"
                                label="Link Expiry Date (Optional)"
                                placeholder="Select the last day the link can be paid"
                                minDate={getEarliestLinkExpiryDate()}
                                maxDate={getLatestLinkExpiryDate()}
                                classes="w-full"
                            />

                            <SwitchInput name="acceptPartial" label="Accept partial payments" />

                            {values.acceptPartial && (
                                <TextInput
                                    name="firstMinPartialAmount"
                                    type="text"
                                    size="large"
                                    label="Minimum First Payment (Optional)"
                                    placeholder="Enter the smallest first payment allowed"
                                    allowTwoDecimalsOnly
                                    inputMode="decimal"
                                />
                            )}

                            <Flex vertical gap={8} className="mb-2">
                                <Typography.Text className="text-[13px] font-medium text-[#1F2A44]">
                                    Send the link to the customer
                                </Typography.Text>
                                <CheckboxInput name="notifySms">By SMS</CheckboxInput>
                                <CheckboxInput name="notifyEmail">By email</CheckboxInput>
                            </Flex>
                        </>
                    )}

                    <Flex gap={12} className="mt-3">
                        <Button size="large" block onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button
                            type="primary"
                            danger
                            size="large"
                            block
                            loading={loading}
                            onClick={() => handleSubmit()}
                        >
                            Create Payment Link
                        </Button>
                    </Flex>
                </Form>
            )}
        </Formik>
    );
};

export default CreatePaymentLinkForm;
