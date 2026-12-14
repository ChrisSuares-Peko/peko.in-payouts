import React, { useEffect, useRef, useState } from 'react';

import { Alert, Flex, Form, Modal, Radio, Typography } from 'antd';
import dayjs from 'dayjs';
import { Formik, FormikProps, useFormikContext } from 'formik';
import * as Yup from 'yup';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { InfoTip } from './LeaveOverviewCards';
import { dayDate, daysText, fullDate } from './leaveText';
import {
    previewCancelApi,
    previewResubmitCancelApi,
    requestCancelApi,
    resubmitCancelApi,
} from '../../api/leaves';
import { LeaveRequestDetail } from '../../types';

const { Text } = Typography;

// ESS → Leave → My requests › Cancel leave, as in the prototype: cancel the whole leave or from
// a later day, with a reason. It goes for approval; the leave stays booked until approved.
// Checked live as the employee picks (nothing saved): "Cancelling … N days back to the
// balance", or why it can't be — past days can only be given back if they were worked (a
// check-in), and a paid month can't change — with Send for approval off until it's fine.
// `resubmit`: a cancellation the approver sent back ("Ask for update") — same leave and days,
// the employee updates the reason and sends it again (prototype).

type Values = { scope: 'WHOLE' | 'FROM'; from: string; reason: string };

type Props = {
    leave: LeaveRequestDetail;
    resubmit?: boolean;
    onClose: () => void;
    onSent: () => void;
};

const SCOPE_OPTIONS = [
    { label: 'Whole leave', value: 'WHOLE' },
    { label: 'From a date', value: 'FROM' },
];

type Check = { ok: boolean; problem: string | null; from: string; days: number };

/** Asks the server about the chosen scope / date whenever it changes. */
const CancelCheck = ({
    leaveId,
    requestId,
    onCheck,
}: {
    leaveId: string;
    requestId: string | null;
    onCheck: (check: Check | null, checking: boolean) => void;
}) => {
    const { values } = useFormikContext<Values>();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const cancelFrom = values.scope === 'FROM' ? values.from : null;
    useEffect(() => {
        if (values.scope === 'FROM' && !values.from) {
            onCheck(null, false);
            return undefined;
        }
        let live = true;
        onCheck(null, true);
        const timer = setTimeout(async () => {
            try {
                const scope = { userType: role, userId: id };
                const check = requestId
                    ? await previewResubmitCancelApi(scope, requestId)
                    : await previewCancelApi(scope, leaveId, cancelFrom);
                if (live) onCheck(check, false);
            } catch (error: any) {
                if (live)
                    onCheck(
                        {
                            ok: false,
                            problem:
                                error?.response?.data?.message ||
                                'This leave can’t be cancelled right now.',
                            from: '',
                            days: 0,
                        },
                        false
                    );
            }
        }, 250);
        return () => {
            live = false;
            clearTimeout(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [leaveId, requestId, values.scope, cancelFrom]);
    return null;
};

const schema = Yup.object({
    from: Yup.string().test(
        'from',
        'Pick the date to cancel from.',
        (value, ctx) => ctx.parent.scope !== 'FROM' || !!value
    ),
    reason: Yup.string()
        .trim()
        .required('Add a short reason.')
        .max(300, 'Keep the reason to 300 characters.'),
});

const CancelLeaveModal = ({ leave: given, resubmit = false, onClose, onSent }: Props) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const formRef = useRef<FormikProps<Values> | null>(null);
    const [sending, setSending] = useState(false);
    const [check, setCheck] = useState<Check | null>(null);
    const [checking, setChecking] = useState(true);
    const onCheck = React.useCallback((next: Check | null, busy: boolean) => {
        setCheck(next);
        setChecking(busy);
    }, []);
    // Resubmitting: `given` is the cancellation request; its leave is what's being cancelled.
    const request = resubmit ? given : null;
    const leave = {
        id: request ? request.leave?.id || '' : given.id,
        typeName: (request ? request.leave?.typeOfLeave : given.typeOfLeave)?.name,
        start: (request ? request.leave?.start : given.start) || '',
        // The leave's last day; for a sent-back cancellation, the last day it cancels.
        leaveEnd: (request ? request.leave?.end : given.end) || '',
        end: (request ? request.cancelTo || request.leave?.end : given.end) || '',
        isUnpaid: !!(request ? request.leave?.isUnpaidLeave : given.isUnpaidLeave),
    };
    const { start, end, isUnpaid } = leave;
    const isRange = !request && dayjs(end).isAfter(dayjs(start), 'day');
    const approvers = (given.newRequestApprovers || []).map(a => a.name).join(' → ');

    const submit = async (values: Values) => {
        setSending(true);
        try {
            const scope = { userType: role, userId: id };
            if (request) {
                await resubmitCancelApi(scope, request.id, { reason: values.reason.trim() });
            } else {
                await requestCancelApi(scope, leave.id, {
                    cancelFrom: values.scope === 'FROM' ? values.from : undefined,
                    reason: values.reason.trim(),
                });
            }
            dispatch(
                showToast({
                    description: request
                        ? 'Cancellation updated and sent for approval'
                        : 'Cancellation sent for approval',
                    variant: 'success',
                })
            );
            onSent();
        } catch (error: any) {
            dispatch(
                showToast({
                    description: error?.response?.data?.message || 'Something went wrong.',
                    variant: 'error',
                })
            );
        } finally {
            setSending(false);
        }
    };

    return (
        <Modal
            open
            title={(() => {
                if (request) return 'Update cancellation';
                return isUnpaid ? 'Cancel loss of pay' : 'Cancel leave';
            })()}
            okText={request ? 'Resubmit' : 'Send for approval'}
            cancelText={request ? 'Close' : 'Keep leave'}
            onOk={() => formRef.current?.submitForm()}
            onCancel={onClose}
            okButtonProps={{ loading: sending, disabled: checking || !!check?.problem }}
            width={520}
            destroyOnClose
            maskClosable={false}
        >
            <Formik
                innerRef={formRef}
                initialValues={
                    { scope: 'WHOLE', from: '', reason: request?.reason || '' } as Values
                }
                validationSchema={schema}
                onSubmit={submit}
            >
                {({ values, setFieldValue }) => (
                    <Form layout="vertical" component="div">
                        <CancelCheck
                            leaveId={leave.id}
                            requestId={request?.id || null}
                            onCheck={onCheck}
                        />
                        <Flex vertical gap={12} className="pt-1 [&_.ant-form-item]:!mb-0">
                            <Text className="text-sm text-valueText">
                                {leave.typeName},{' '}
                                {dayjs(leave.leaveEnd).isAfter(dayjs(start), 'day')
                                    ? `${dayDate(start)} – ${dayDate(leave.leaveEnd)}`
                                    : dayDate(start)}
                            </Text>
                            {isRange && (
                                <Flex vertical gap={4}>
                                    <Text className="text-sm">Cancel from</Text>
                                    <Radio.Group
                                        optionType="button"
                                        options={SCOPE_OPTIONS}
                                        value={values.scope}
                                        aria-label="Cancel from"
                                        onChange={event =>
                                            setFieldValue('scope', event.target.value)
                                        }
                                    />
                                </Flex>
                            )}
                            {isRange && values.scope === 'FROM' && (
                                <DatePickerInput
                                    name="from"
                                    label="Cancel from date"
                                    placeholder="Pick a date"
                                    classes="w-full"
                                    minDate={dayjs(start).add(1, 'day')}
                                    maxDate={dayjs(end)}
                                />
                            )}
                            {check && !check.problem && (
                                <div className="rounded-lg bg-bgGray px-3 py-2">
                                    <Text type="secondary" className="block text-xs">
                                        Cancelling
                                    </Text>
                                    <Text className="text-sm font-medium">
                                        {leave.typeName},{' '}
                                        {check.from && check.from < end.slice(0, 10)
                                            ? `${dayDate(check.from)} – ${dayDate(end)}`
                                            : dayDate(check.from || start)}
                                        {' · '}
                                        {daysText(check.days)} back to the balance
                                    </Text>
                                    {values.scope === 'FROM' && values.from && (
                                        <Text type="secondary" className="block text-xs">
                                            Days before {fullDate(values.from)} stay as leave.
                                        </Text>
                                    )}
                                    {request && check.from && check.from > start.slice(0, 10) && (
                                        <Text type="secondary" className="block text-xs">
                                            Days before {fullDate(check.from)} stay as leave.
                                        </Text>
                                    )}
                                </div>
                            )}
                            {check?.problem && (
                                <Alert type="warning" showIcon message={check.problem} />
                            )}
                            <TextAreaInput
                                name="reason"
                                label="Reason"
                                placeholder="A short reason for your approver"
                                maxLength={300}
                            />
                            <Flex align="start" gap={6}>
                                <Text type="secondary" className="text-xs">
                                    {approvers ? `Approval: ${approvers}. ` : ''}The leave stays
                                    booked until the cancellation is approved; then your attendance
                                    and timesheet update.
                                </Text>
                                <InfoTip
                                    title="Past days can only be cancelled if you worked them (checked in on each day)."
                                    label="About cancelling past days"
                                />
                            </Flex>
                        </Flex>
                    </Form>
                )}
            </Formik>
        </Modal>
    );
};

export default CancelLeaveModal;
