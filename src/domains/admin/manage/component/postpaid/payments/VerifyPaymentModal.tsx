import { useEffect, useState } from 'react';

import { Alert, Button, Col, Flex, Modal, Row, Skeleton, Typography } from 'antd';
import dayjs from 'dayjs';
import { Form, Formik } from 'formik';
import * as Yup from 'yup';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { MODAL_BODY_STYLES } from '@components/molecular/postpaidUi';
import { StatusTag } from '@components/molecular/statusTag';

import PaymentEffect from './PaymentEffect';
import PaymentProofPane from './PaymentProofPane';
import PaymentSummary from './PaymentSummary';
import {
    PAYMENT_APPROVAL_LABELS,
    REMARKS_MAX,
    needsSecondApproval,
    paymentStatusMeta,
    receivedDifference,
} from './statusMeta';
import usePaymentActions from '../../../hooks/postpaid/usePaymentActions';
import usePaymentDetail from '../../../hooks/postpaid/usePaymentDetail';
import { formatMoney } from '../../../utils/postpaid/money';
import RemarksModal from '../applications/RemarksModal';

const { Text } = Typography;

type VerifyPaymentModalProps = {
    paymentId: string | null;
    actions: ReturnType<typeof usePaymentActions>;
    onClose: () => void;
};

const schema = Yup.object({
    receivedAmount: Yup.number()
        .typeError('Enter the amount the bank credited.')
        .positive('Enter the amount the bank credited.')
        .required('Enter the amount the bank credited.'),
    valueDate: Yup.string().required('Enter the date the bank credited the amount.'),
    remarks: Yup.string().max(REMARKS_MAX, `Keep the remarks under ${REMARKS_MAX} characters.`),
});

const today = () => dayjs().format('YYYY-MM-DD');

const VerifyPaymentModal = ({ paymentId, actions, onClose }: VerifyPaymentModalProps) => {
    const { detail, proof, isLoading } = usePaymentDetail(paymentId);
    const [rejecting, setRejecting] = useState(false);

    useEffect(() => {
        setRejecting(false);
    }, [paymentId]);

    const status = detail ? paymentStatusMeta(detail) : null;
    const pending = detail?.status === 'initiated' && detail.method === 'bankTransfer';
    const waiting = Boolean(detail?.pendingApprovalId);
    const decidable = pending && !waiting;

    return (
        <Formik
            enableReinitialize
            initialValues={{
                receivedAmount: detail ? String(detail.amount) : '',
                valueDate: today(),
                remarks: '',
            }}
            validationSchema={schema}
            onSubmit={async values => {
                if (!detail) return;
                const ok = await actions.verify(detail.id, {
                    receivedAmount: Number(values.receivedAmount),
                    valueDate: values.valueDate,
                    remarks: values.remarks.trim(),
                });
                if (ok) onClose();
            }}
        >
            {({ submitForm, values }) => {
                const secondAdmin =
                    detail !== null &&
                    needsSecondApproval(detail.approvalLimit, values.receivedAmount);
                const difference = detail
                    ? receivedDifference(detail.amount, values.receivedAmount)
                    : null;
                return (
                    <Modal
                        styles={MODAL_BODY_STYLES}
                        open={paymentId !== null}
                        onCancel={onClose}
                        centered
                        width={900}
                        destroyOnHidden
                        title={
                            <Flex align="center" gap={12}>
                                <Text className="text-base font-semibold text-textHeadings">
                                    Verify bank transfer
                                </Text>
                                {status && <StatusTag tone={status.tone} label={status.label} />}
                            </Flex>
                        }
                        footer={
                            <Flex justify="end" gap={8}>
                                <Button onClick={onClose} disabled={actions.isBusy}>
                                    Cancel
                                </Button>
                                {decidable && (
                                    <>
                                        <Button
                                            danger
                                            disabled={actions.isBusy}
                                            onClick={() => setRejecting(true)}
                                        >
                                            Reject
                                        </Button>
                                        <Button
                                            type="primary"
                                            loading={actions.isBusy}
                                            onClick={submitForm}
                                        >
                                            {secondAdmin
                                                ? 'Send for second approval'
                                                : 'Verify payment'}
                                        </Button>
                                    </>
                                )}
                            </Flex>
                        }
                    >
                        {!detail ? (
                            <Skeleton active paragraph={{ rows: 6 }} />
                        ) : (
                            <Row gutter={[20, 20]} className="pt-2">
                                <Col xs={24} md={12}>
                                    <PaymentProofPane
                                        detail={detail}
                                        proof={proof}
                                        isLoading={isLoading}
                                    />
                                </Col>
                                <Col xs={24} md={12}>
                                    <Flex vertical gap={16}>
                                        <PaymentSummary detail={detail} />
                                        <PaymentEffect
                                            detail={detail}
                                            amount={decidable ? values.receivedAmount : undefined}
                                        />
                                        {waiting && detail.pendingApprovalType && (
                                            <Alert
                                                type="info"
                                                showIcon
                                                className="rounded-xl"
                                                message={
                                                    PAYMENT_APPROVAL_LABELS[
                                                        detail.pendingApprovalType
                                                    ]
                                                }
                                                description={`Approval #${detail.pendingApprovalId} is waiting in the approvals queue.`}
                                            />
                                        )}
                                        {decidable && (
                                            <Form>
                                                <Flex vertical gap={4}>
                                                    <Text className="text-sm font-semibold text-textHeadings">
                                                        What the bank credited
                                                    </Text>
                                                    <TextInput
                                                        name="receivedAmount"
                                                        type="text"
                                                        label="Amount received"
                                                        placeholder="0.00"
                                                        prefix="₹"
                                                        isRequired
                                                        allowDecimalsOnly
                                                    />
                                                    {difference && (
                                                        <Text className="text-xs text-statusWarningText">
                                                            {difference}
                                                        </Text>
                                                    )}
                                                    <DatePickerInput
                                                        name="valueDate"
                                                        label="Value date"
                                                        placeholder="Pick the date"
                                                        isRequired
                                                        format="YYYY-MM-DD"
                                                        disabledDate={current =>
                                                            current.isAfter(dayjs(), 'day')
                                                        }
                                                    />
                                                    <TextAreaInput
                                                        name="remarks"
                                                        label="Remarks"
                                                        placeholder="Narration or anything worth keeping, optional"
                                                        maxLength={REMARKS_MAX}
                                                        minRows={2}
                                                    />
                                                    {detail.approvalLimit !== null &&
                                                        detail.approvalLimit !== undefined && (
                                                            <Text className="text-xs text-muted">
                                                                Amounts above{' '}
                                                                {formatMoney(detail.approvalLimit)}{' '}
                                                                need a second admin.
                                                            </Text>
                                                        )}
                                                </Flex>
                                            </Form>
                                        )}
                                    </Flex>
                                </Col>
                            </Row>
                        )}
                        {detail && (
                            <RemarksModal
                                open={rejecting}
                                title={`Reject ${detail.reference ?? 'payment'}`}
                                description="The corporate sees this reason on the bill and can submit the transfer again."
                                label="Reason"
                                placeholder="Why this transfer could not be matched"
                                confirmLabel="Reject payment"
                                maxLength={REMARKS_MAX}
                                isBusy={actions.isBusy}
                                onCancel={() => setRejecting(false)}
                                onConfirm={async remarks => {
                                    if (await actions.reject(detail.id, remarks)) {
                                        setRejecting(false);
                                        onClose();
                                    }
                                }}
                            />
                        )}
                    </Modal>
                );
            }}
        </Formik>
    );
};

export default VerifyPaymentModal;
