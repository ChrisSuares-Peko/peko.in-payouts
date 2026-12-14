import { useEffect, useState } from 'react';

import { CopyOutlined, PaperClipOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Modal, Row, Typography, Upload, message } from 'antd';
import { RcFile } from 'antd/es/upload';
import { Form, Formik } from 'formik';
import * as Yup from 'yup';

import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { checkFile, readAsBase64 } from '@components/molecular/postpaidForm/DocumentUploader';
import { MODAL_BODY_STYLES } from '@components/molecular/postpaidUi';
import { useAppSelector } from '@src/hooks/store';

import { BankAccount, BillDetail, SubmitPaymentPayload } from '../../types';
import { formatMoney } from '../../utils/applicationMeta';
import {
    PROOF_REQUIRED_FROM,
    PROOF_RULES,
    REFERENCE_PATTERN,
    SENDER_RULES,
    VERIFICATION_TIME,
    normalizeReference,
    otherBillsDue,
    remainingDue,
} from '../../utils/paymentMeta';
import { monthLabel, toPaise } from '../../utils/walletMeta';
import Note from '../common/Note';

const { Text } = Typography;

type PayBillModalProps = {
    open: boolean;
    bill: BillDetail;
    isBusy: boolean;
    mode?: 'bill' | 'advance';
    onCancel: () => void;
    onSubmit: (payload: SubmitPaymentPayload) => Promise<boolean>;
};

type Proof = SubmitPaymentPayload['proof'];

const schema = Yup.object({
    amount: Yup.number()
        .typeError('Enter the amount you transferred.')
        .positive('Enter the amount you transferred.')
        .required('Enter the amount you transferred.'),
    reference: Yup.string()
        .transform(normalizeReference)
        .matches(
            REFERENCE_PATTERN,
            'Enter the bank reference (UTR) as it appears on your transfer: 12 to 22 letters or digits.'
        )
        .required('Enter the bank reference (UTR) of your transfer.'),
    note: Yup.string().max(255, 'Keep the note under 255 characters.'),
});

export const bankDetailRows = (account: BankAccount) => [
    { label: 'Account name', value: account.accountName },
    { label: 'Account number', value: account.accountNumber },
    { label: 'IFSC', value: account.ifsc },
    {
        label: 'Bank',
        value: account.branch ? `${account.bankName}, ${account.branch}` : account.bankName,
    },
];

const copyText = (text: string, done: string) => {
    navigator.clipboard?.writeText(text);
    message.success(done);
};

const BankDetailRow = ({ label, value }: { label: string; value: string }) => (
    <Flex
        align="center"
        justify="space-between"
        gap={12}
        className="border-b border-lineLight px-4 py-2 last:border-b-0"
    >
        <Flex vertical gap={0} className="min-w-0">
            <Text className="text-xs text-inkMuted">{label}</Text>
            <Text className="text-sm font-medium text-ink">{value}</Text>
        </Flex>
        <Button
            type="text"
            size="small"
            icon={<CopyOutlined />}
            aria-label={`Copy ${label}`}
            onClick={() => copyText(value, `${label} copied`)}
        />
    </Flex>
);

const BankDetails = ({ account }: { account: BankAccount }) => {
    const rows = bankDetailRows(account);
    return (
        <Flex vertical className="rounded-xl border border-lineLight">
            <Flex
                align="center"
                justify="space-between"
                gap={8}
                className="border-b border-lineLight px-4 py-2"
            >
                <Text className="text-sm font-semibold text-ink">Transfer to this account</Text>
                <Button
                    type="link"
                    size="small"
                    className="!px-0"
                    onClick={() =>
                        copyText(
                            rows.map(row => `${row.label}: ${row.value}`).join('\n'),
                            'Bank details copied'
                        )
                    }
                >
                    Copy all
                </Button>
            </Flex>
            {rows.map(row => (
                <BankDetailRow key={row.label} label={row.label} value={row.value} />
            ))}
            <Text className="px-4 py-2 text-xs text-inkMuted">
                NEFT, RTGS or IMPS only. Cheques and cash deposits are not accepted. {SENDER_RULES}
            </Text>
        </Flex>
    );
};

const PayBillModal = ({
    open,
    bill,
    isBusy,
    mode = 'bill',
    onCancel,
    onSubmit,
}: PayBillModalProps) => {
    const username = useAppSelector(state => state.reducer.auth.username);
    const [proof, setProof] = useState<Proof>(undefined);
    const [fileError, setFileError] = useState<string | null>(null);
    const advance = mode === 'advance';
    const amount = advance ? '' : remainingDue(bill);
    const purpose =
        toPaise(otherBillsDue(bill)) > 0
            ? 'to settle everything due on your Postpaid account'
            : `for your ${monthLabel(bill.billMonth)} bill`;
    const verifying =
        toPaise(bill.pendingAmount) > 0
            ? ` ${formatMoney(bill.pendingAmount)} you submitted earlier is still under verification.`
            : '';
    const intro = advance
        ? `Transfer any amount you want to keep as credit on your Postpaid account, from your business bank account.${verifying}`
        : `Transfer ${formatMoney(amount)} ${purpose} from your business bank account.${verifying}`;

    useEffect(() => {
        if (open) {
            setProof(undefined);
            setFileError(null);
        }
    }, [open]);

    const pickFile = async (file: RcFile) => {
        const problem = checkFile(file, PROOF_RULES);
        if (problem) {
            setFileError(problem);
            return Upload.LIST_IGNORE;
        }
        const base64 = await readAsBase64(file);
        setProof({ base64, format: file.name.split('.').pop() ?? '', name: file.name });
        setFileError(null);
        return false;
    };

    return (
        <Formik
            enableReinitialize
            initialValues={{ amount, reference: '', note: '' }}
            validationSchema={schema}
            onSubmit={async values => {
                if (Number(values.amount) >= PROOF_REQUIRED_FROM && !proof) {
                    setFileError(
                        `Attach the transfer receipt for payments of ${formatMoney(PROOF_REQUIRED_FROM)} or more.`
                    );
                    return;
                }
                const ok = await onSubmit({
                    ...(bill.issued && !advance ? { billMonth: bill.billMonth } : {}),
                    amount: Number(values.amount),
                    reference: normalizeReference(values.reference),
                    ...(advance ? { advance: true } : {}),
                    note: values.note.trim(),
                    ...(proof ? { proof } : {}),
                });
                if (ok) onCancel();
            }}
        >
            {({ submitForm }) => (
                <Modal
                    open={open}
                    onCancel={onCancel}
                    title={advance ? 'Pay in advance' : 'Pay by bank transfer'}
                    width={920}
                    centered
                    destroyOnHidden
                    styles={MODAL_BODY_STYLES}
                    footer={
                        <Flex justify="end" gap={8}>
                            <Button onClick={onCancel} disabled={isBusy}>
                                Cancel
                            </Button>
                            <Button type="primary" loading={isBusy} onClick={submitForm}>
                                {advance ? 'Submit advance payment' : 'Submit payment'}
                            </Button>
                        </Flex>
                    }
                >
                    <Form>
                        <Row gutter={[24, 16]} className="pt-2">
                            <Col xs={24} md={12}>
                                <Flex vertical gap={12}>
                                    <Note message={intro} />
                                    {bill.bankAccount ? (
                                        <BankDetails account={bill.bankAccount} />
                                    ) : (
                                        <Note
                                            tone="warning"
                                            message="Bank transfer details aren’t available yet. Contact support before you transfer."
                                        />
                                    )}
                                    <Note
                                        tone="warning"
                                        message="Add your Peko Account Number in the remarks"
                                    >
                                        <Flex vertical gap={4}>
                                            <Text
                                                copyable={{
                                                    text: username,
                                                    tooltips: ['Copy', 'Copied'],
                                                }}
                                                className="text-lg font-semibold tracking-wide text-ink"
                                            >
                                                {username || '–'}
                                            </Text>
                                            <Text className="text-sm text-inkMuted">
                                                Put {username || 'your Peko Account Number'} in the
                                                remarks (narration) of the transfer so we can match
                                                it to your account. Transfers without it take longer
                                                to verify.
                                            </Text>
                                        </Flex>
                                    </Note>
                                </Flex>
                            </Col>
                            <Col xs={24} md={12}>
                                <Flex vertical gap={4} className="mb-4">
                                    <Text className="text-sm font-semibold text-ink">
                                        After you’ve paid
                                    </Text>
                                    <Text className="text-xs text-inkMuted">
                                        Enter the bank reference (UTR) of the transfer. We verify it
                                        against the bank credit within {VERIFICATION_TIME} on
                                        working days and{' '}
                                        {advance ? 'add it to your credit' : 'close the bill'}.
                                    </Text>
                                </Flex>
                                <TextInput
                                    name="amount"
                                    type="text"
                                    label="Amount transferred"
                                    placeholder="0.00"
                                    prefix="₹"
                                    isRequired
                                    allowDecimalsOnly
                                />
                                <TextInput
                                    name="reference"
                                    type="text"
                                    label="Bank reference (UTR)"
                                    placeholder="For example N123456789012345"
                                    isRequired
                                    maxLength={30}
                                />
                                <TextAreaInput
                                    name="note"
                                    label="Note"
                                    placeholder="Anything our team should know, optional"
                                    maxLength={255}
                                    minRows={2}
                                />
                                <Flex vertical gap={6}>
                                    <Text className="text-sm text-textBody">
                                        Screenshot or receipt (PDF, JPG or PNG up to 5 MB). Required
                                        for {formatMoney(PROOF_REQUIRED_FROM)} or more.
                                    </Text>
                                    <Upload
                                        accept={PROOF_RULES.accept.join(',')}
                                        maxCount={1}
                                        showUploadList={false}
                                        beforeUpload={pickFile}
                                    >
                                        <Button icon={<UploadOutlined />}>Attach proof</Button>
                                    </Upload>
                                    {proof && (
                                        <Text className="text-sm text-textHeadings">
                                            <PaperClipOutlined /> {proof.name}
                                        </Text>
                                    )}
                                    {fileError && (
                                        <Text type="danger" className="text-xs">
                                            {fileError}
                                        </Text>
                                    )}
                                </Flex>
                            </Col>
                        </Row>
                    </Form>
                </Modal>
            )}
        </Formik>
    );
};

export default PayBillModal;
