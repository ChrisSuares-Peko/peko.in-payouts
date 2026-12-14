import { useMemo } from 'react';

import { Button, Flex, Form, Modal, Typography } from 'antd';
import dayjs from 'dayjs';
import { FormikProvider, useFormik } from 'formik';
import * as Yup from 'yup';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { PAYMENT_MODE_OPTIONS } from '../../constants/settings';
import { DocumentRow } from '../../types/documents';
import { CASH_LIMIT_MESSAGE, exceedsCashLimit } from '../../utils/cashLimit';
import { formatCurrencyAmount } from '../../utils/helperFunctions';

export type MarkAsPaidValues = {
    paymentDate: string;
    paymentMethod: string;
    referenceId: string;
};

interface Props {
    invoice: DocumentRow | null;
    saving: boolean;
    onClose: () => void;
    onConfirm: (values: MarkAsPaidValues) => Promise<boolean>;
}

const buildSchema = (amount: number | string, currency?: string) =>
    Yup.object({
        paymentDate: Yup.string().required('Date is required'),
        paymentMethod: Yup.string()
            .required('Payment method is required')
            .test(
                'cash-limit',
                CASH_LIMIT_MESSAGE,
                method => !exceedsCashLimit(method, amount, currency)
            ),
        referenceId: Yup.string().max(30, 'Reference can be at most 30 characters'),
    });

// Confirmation for "Mark as paid": records the outstanding balance as one payment with the
// date, method and reference the user enters (it used to fire instantly with method "Others").
const MarkAsPaidModal = ({ invoice, saving, onClose, onConfirm }: Props) => {
    const due = invoice?.originalAmountDue ?? invoice?.amountDue ?? 0;
    const schema = useMemo(() => buildSchema(due, invoice?.currency), [due, invoice?.currency]);
    const formik = useFormik<MarkAsPaidValues>({
        initialValues: {
            paymentDate: dayjs().format('YYYY-MM-DD'),
            paymentMethod: '',
            referenceId: '',
        },
        validationSchema: schema,
        enableReinitialize: true,
        onSubmit: async values => {
            const ok = await onConfirm(values);
            if (ok) handleClose();
        },
    });

    const handleClose = () => {
        formik.resetForm();
        onClose();
    };

    const invoiceLabel = invoice ? `${invoice.prefix ?? ''}${invoice.documentNumber ?? ''}` : '';

    return (
        <FormikProvider value={formik}>
            <Modal
                open={!!invoice}
                onCancel={handleClose}
                title={
                    <Typography.Text className="text-base font-semibold">
                        {`Mark ${invoiceLabel} as paid?`}
                    </Typography.Text>
                }
                footer={null}
                width={460}
                destroyOnClose
            >
                <Typography.Paragraph className="text-sm text-[#475569] mt-2">
                    {`The outstanding ${formatCurrencyAmount(due, invoice?.currency)} will be recorded as a payment and the invoice marked as paid.`}
                </Typography.Paragraph>
                <Form layout="vertical" colon={false}>
                    <DatePickerInput
                        name="paymentDate"
                        label="Payment Date"
                        placeholder="Select date"
                        isRequired
                        classes="w-full"
                        maxDate={dayjs()}
                    />
                    <SelectInput
                        name="paymentMethod"
                        label="Payment Method"
                        placeholder="Select method"
                        options={PAYMENT_MODE_OPTIONS}
                        isRequired
                    />
                    <TextInput
                        name="referenceId"
                        label="Reference"
                        placeholder="Transaction ID / Cheque no."
                        type="text"
                        maxLength={30}
                    />
                    <Flex justify="flex-end" gap={8} className="mt-2">
                        <Button onClick={handleClose} disabled={saving}>
                            Cancel
                        </Button>
                        <Button
                            type="primary"
                            danger
                            onClick={() => formik.handleSubmit()}
                            loading={saving}
                        >
                            Mark as Paid
                        </Button>
                    </Flex>
                </Form>
            </Modal>
        </FormikProvider>
    );
};

export default MarkAsPaidModal;
