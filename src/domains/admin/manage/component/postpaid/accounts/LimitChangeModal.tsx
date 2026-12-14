import { Button, Descriptions, Flex, Modal, Typography } from 'antd';
import { Form, Formik } from 'formik';
import * as Yup from 'yup';

import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { MODAL_BODY_STYLES } from '@components/molecular/postpaidUi';

import { REMARKS_MAX } from './statusMeta';
import { LimitChangePayload, PostpaidAccountDetail } from '../../../types/postpaid/accounts';
import { formatMoney, limitDifference } from '../../../utils/postpaid/money';

type LimitChangeModalProps = {
    open: boolean;
    detail: PostpaidAccountDetail;
    isBusy: boolean;
    onCancel: () => void;
    onSubmit: (payload: LimitChangePayload) => Promise<boolean>;
};

const schema = Yup.object({
    creditLimit: Yup.number()
        .typeError('Enter the new credit limit.')
        .positive('The credit limit must be more than zero.')
        .required('Enter the new credit limit.'),
    remarks: Yup.string().max(REMARKS_MAX, `Keep the reason under ${REMARKS_MAX} characters.`),
});

const LimitChangeModal = ({ open, detail, isBusy, onCancel, onSubmit }: LimitChangeModalProps) => (
    <Formik
        enableReinitialize
        initialValues={{ creditLimit: String(detail.creditLimit), remarks: '' }}
        validationSchema={schema}
        onSubmit={async values => {
            const ok = await onSubmit({
                creditLimit: Number(values.creditLimit),
                remarks: values.remarks.trim(),
            });
            if (ok) onCancel();
        }}
    >
        {({ submitForm, values }) => (
            <Modal
                centered
                styles={MODAL_BODY_STYLES}
                open={open}
                onCancel={onCancel}
                title="Change the credit limit"
                width={520}
                destroyOnHidden
                footer={
                    <Flex justify="end" gap={8}>
                        <Button onClick={onCancel} disabled={isBusy}>
                            Cancel
                        </Button>
                        <Button type="primary" loading={isBusy} onClick={submitForm}>
                            Send for approval
                        </Button>
                    </Flex>
                }
            >
                <Form>
                    <Flex vertical gap={12} className="pt-2">
                        <TextInput
                            name="creditLimit"
                            type="text"
                            label="New credit limit"
                            placeholder="0.00"
                            prefix="₹"
                            isRequired
                            allowDecimalsOnly
                        />
                        <Descriptions size="small" column={1} colon={false}>
                            <Descriptions.Item label="Current limit">
                                {formatMoney(detail.creditLimit)}
                            </Descriptions.Item>
                            <Descriptions.Item label="New limit">
                                {values.creditLimit ? formatMoney(values.creditLimit) : '–'}
                            </Descriptions.Item>
                            <Descriptions.Item label="Difference">
                                {limitDifference(detail.creditLimit, values.creditLimit)}
                            </Descriptions.Item>
                        </Descriptions>
                        <TextAreaInput
                            name="remarks"
                            label="Reason"
                            placeholder="Why the limit changes, optional"
                            maxLength={REMARKS_MAX}
                            minRows={2}
                        />
                        <Typography.Text className="text-xs text-muted">
                            Another admin approves this before it applies.
                        </Typography.Text>
                    </Flex>
                </Form>
            </Modal>
        )}
    </Formik>
);

export default LimitChangeModal;
