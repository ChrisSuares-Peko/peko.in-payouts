import { useEffect, useRef, useState } from 'react';

import { Button, Flex, Form as AntForm, Modal, Select, Typography } from 'antd';
import dayjs from 'dayjs';
import { Form, Formik } from 'formik';
import * as Yup from 'yup';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { MODAL_BODY_STYLES } from '@components/molecular/postpaidUi';
import { useAppSelector } from '@src/hooks/store';

import { REMARKS_MAX, UTR_PATTERN, normalizeReference } from './statusMeta';
import { getAccounts } from '../../../api/postpaid/accounts';
import { RecordPaymentPayload } from '../../../types/postpaid/payments';
import { corporateLabel } from '../../../utils/postpaid/corporate';

const { Text } = Typography;

type RecordPaymentModalProps = {
    open: boolean;
    isBusy: boolean;
    onCancel: () => void;
    onSubmit: (payload: RecordPaymentPayload) => Promise<boolean>;
};

type CorporateOption = { value: number; label: string };

const SEARCH_DELAY_MS = 300;

const schema = Yup.object({
    corporateId: Yup.number()
        .typeError('Pick the corporate the credit belongs to.')
        .required('Pick the corporate the credit belongs to.'),
    receivedAmount: Yup.number()
        .typeError('Enter the amount the bank credited.')
        .positive('Enter the amount the bank credited.')
        .required('Enter the amount the bank credited.'),
    reference: Yup.string()
        .transform(normalizeReference)
        .matches(
            UTR_PATTERN,
            'Enter the UTR as it appears in the bank statement: 12 to 22 letters or digits.'
        )
        .required('Enter the UTR from the bank statement.'),
    valueDate: Yup.string().required('Enter the date the bank credited the amount.'),
    remarks: Yup.string().max(REMARKS_MAX, `Keep the remarks under ${REMARKS_MAX} characters.`),
});

const RecordPaymentModal = ({ open, isBusy, onCancel, onSubmit }: RecordPaymentModalProps) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [options, setOptions] = useState<CorporateOption[]>([]);
    const [searching, setSearching] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(
        () => () => {
            if (timer.current) clearTimeout(timer.current);
        },
        []
    );

    const search = (text: string) => {
        if (timer.current) clearTimeout(timer.current);
        const searchText = text.trim();
        if (!searchText) {
            setOptions([]);
            return;
        }
        timer.current = setTimeout(async () => {
            setSearching(true);
            const res = await getAccounts({
                userType: role,
                userId: id,
                searchText,
                page: 1,
                itemsPerPage: 10,
            });
            setSearching(false);
            setOptions(
                res
                    ? res.data.map(row => ({
                          value: Number(row.corporateId),
                          label: corporateLabel(row.corporate, row.corporateId),
                      }))
                    : []
            );
        }, SEARCH_DELAY_MS);
    };

    return (
        <Formik
            enableReinitialize
            initialValues={{
                corporateId: undefined as number | undefined,
                receivedAmount: '',
                reference: '',
                valueDate: dayjs().format('YYYY-MM-DD'),
                remarks: '',
            }}
            validationSchema={schema}
            onSubmit={async values => {
                const ok = await onSubmit({
                    corporateId: Number(values.corporateId),
                    receivedAmount: Number(values.receivedAmount),
                    reference: normalizeReference(values.reference),
                    valueDate: values.valueDate,
                    remarks: values.remarks.trim(),
                });
                if (ok) onCancel();
            }}
        >
            {({ submitForm, values, errors, touched, setFieldValue, setFieldTouched }) => (
                <Modal
                    centered
                    styles={MODAL_BODY_STYLES}
                    open={open}
                    onCancel={onCancel}
                    title="Record a bank credit"
                    width={560}
                    destroyOnHidden
                    footer={
                        <Flex justify="end" gap={8}>
                            <Button onClick={onCancel} disabled={isBusy}>
                                Cancel
                            </Button>
                            <Button type="primary" loading={isBusy} onClick={submitForm}>
                                Record and verify
                            </Button>
                        </Flex>
                    }
                >
                    <Form>
                        <Flex vertical gap={12} className="pt-2">
                            <Text className="text-sm text-textBody">
                                For a credit in the bank statement that no corporate submitted. It
                                is matched to the corporate and verified like a submission; amounts
                                above the ops limit still go to a second admin.
                            </Text>
                            <AntForm.Item
                                label="Corporate"
                                required
                                validateStatus={
                                    touched.corporateId && errors.corporateId ? 'error' : ''
                                }
                                help={touched.corporateId && errors.corporateId}
                                className="!mb-0"
                            >
                                <Select
                                    showSearch
                                    aria-label="Corporate"
                                    placeholder="Search by company name"
                                    filterOption={false}
                                    loading={searching}
                                    options={options}
                                    value={values.corporateId}
                                    notFoundContent={
                                        searching ? 'Searching…' : 'No Postpaid account'
                                    }
                                    onSearch={search}
                                    onChange={value => setFieldValue('corporateId', value)}
                                    onBlur={() => setFieldTouched('corporateId', true)}
                                />
                            </AntForm.Item>
                            <TextInput
                                name="receivedAmount"
                                type="text"
                                label="Amount received"
                                placeholder="0.00"
                                prefix="₹"
                                isRequired
                                allowDecimalsOnly
                            />
                            <TextInput
                                name="reference"
                                type="text"
                                label="Reference (UTR)"
                                placeholder="As it appears in the bank statement"
                                isRequired
                                maxLength={30}
                            />
                            <DatePickerInput
                                name="valueDate"
                                label="Value date"
                                placeholder="Pick the date"
                                isRequired
                                format="YYYY-MM-DD"
                                disabledDate={current => current.isAfter(dayjs(), 'day')}
                            />
                            <TextAreaInput
                                name="remarks"
                                label="Remarks"
                                placeholder="Narration or how it was matched, optional"
                                maxLength={REMARKS_MAX}
                                minRows={2}
                            />
                        </Flex>
                    </Form>
                </Modal>
            )}
        </Formik>
    );
};

export default RecordPaymentModal;
