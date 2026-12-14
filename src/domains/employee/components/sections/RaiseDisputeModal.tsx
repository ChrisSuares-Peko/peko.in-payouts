import React from 'react';

import { Button, Form, Modal, TimePicker, Typography } from 'antd';
import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import { Field, FieldProps, Formik } from 'formik';
import * as Yup from 'yup';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';

import { DisputeTimes } from '../../api/disputes';
import { noSurroundingSpaces } from '../../schema';

dayjs.extend(utc);
dayjs.extend(timezone);

const { Text } = Typography;

// Times are read and built in office time, not the device's time zone, so a changed
// system time zone can't shift the requested check-in/check-out.
const OFFICE_TZ = 'Asia/Kolkata';

interface DisputeEntry {
    title: string;
    date: string;
    /** The disputed day, YYYY-MM-DD. */
    rawDate: string;
    deduction: string;
    leaveType: string;
    category: string;
    /** Current ISO check-in/check-out on the record, if any. */
    currentCheckIn?: string | null;
    currentCheckOut?: string | null;
    /** Shift in force that day, e.g. "9:30 AM - 6:00 PM" — fills a missing time. */
    shift?: string | null;
}

interface RaiseDisputeModalProps {
    open: boolean;
    entry: DisputeEntry | null;
    onCancel: () => void;
    onSubmit: (reason: string, times: DisputeTimes) => Promise<boolean>;
}

interface DisputeFormValues {
    reason: string;
    description: string;
    /** HH:mm, or '' when not set. */
    checkIn: string;
    checkOut: string;
}

const reasonOptions = [
    { label: 'I was present on this day', value: 'I was present on this day' },
    { label: 'Punch record was not captured', value: 'Punch record was not captured' },
    { label: 'System error / technical issue', value: 'System error / technical issue' },
    { label: 'Approved leave not reflected', value: 'Approved leave not reflected' },
    { label: 'Other', value: 'Other' },
];

// "9:30 AM" / "9 AM" / "18:00" → "HH:mm"; '' when it can't be read.
const shiftTimeToHHmm = (time?: string): string => {
    const parts = time?.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
    if (!parts) return '';
    let hours = Number(parts[1]) % 12;
    if (!parts[3] && Number(parts[1]) === 12) hours = 12;
    if (parts[3]?.toUpperCase() === 'PM') hours += 12;
    return `${String(hours).padStart(2, '0')}:${parts[2] ?? '00'}`;
};

const toHHmm = (iso?: string | null) => (iso ? dayjs(iso).tz(OFFICE_TZ).format('HH:mm') : '');
const atTime = (rawDate: string, hhmm: string) => dayjs.tz(`${rawDate} ${hhmm}`, OFFICE_TZ);
const formatTime = (iso?: string | null) =>
    iso ? dayjs(iso).tz(OFFICE_TZ).format('hh:mm A') : '—';

// Pre-fill: the recorded time when there is one, otherwise the shift's time for that day.
const buildInitialValues = (entry: DisputeEntry | null): DisputeFormValues => {
    const [shiftStart, shiftEnd] = (entry?.shift ?? '').split(' - ');
    return {
        reason: '',
        description: '',
        checkIn: toHHmm(entry?.currentCheckIn) || shiftTimeToHHmm(shiftStart),
        checkOut: toHHmm(entry?.currentCheckOut) || shiftTimeToHHmm(shiftEnd),
    };
};

const buildValidationSchema = (rawDate: string) =>
    Yup.object({
        reason: Yup.string().required('Please select a reason'),
        description: noSurroundingSpaces('Additional details')
            .min(3, 'Please provide at least 3 characters')
            .max(200, 'Additional details cannot exceed 200 characters')
            .required('Please describe your dispute'),
        checkIn: Yup.string().test(
            'not-future',
            'Check-in time cannot be in the future',
            v => !v || !atTime(rawDate, v).isAfter(dayjs())
        ),
        checkOut: Yup.string()
            .test(
                'not-future',
                'Check-out time cannot be in the future',
                v => !v || !atTime(rawDate, v).isAfter(dayjs())
            )
            .test(
                'needs-check-in',
                'Please add a check-in time too',
                (v, ctx) => !v || !!ctx.parent.checkIn
            )
            .test(
                'after-check-in',
                'Check-out must be after check-in',
                (v, ctx) =>
                    !v ||
                    !ctx.parent.checkIn ||
                    atTime(rawDate, v).isAfter(atTime(rawDate, ctx.parent.checkIn))
            ),
    });

const TimeField: React.FC<{ name: 'checkIn' | 'checkOut'; label: string }> = ({ name, label }) => (
    <Field name={name}>
        {({ field, form }: FieldProps<string>) => (
            <Form.Item
                className="flex-1"
                label={label}
                validateStatus={form.errors[name] ? 'error' : ''}
                help={form.errors[name] as React.ReactNode}
            >
                <TimePicker
                    value={field.value ? dayjs(`2000-01-01 ${field.value}`) : null}
                    format="hh:mm A"
                    use12Hours
                    className="w-full"
                    placeholder="Select time"
                    onChange={value => form.setFieldValue(name, value ? value.format('HH:mm') : '')}
                    needConfirm={false}
                />
            </Form.Item>
        )}
    </Field>
);

const RaiseDisputeModal: React.FC<RaiseDisputeModalProps> = ({
    open,
    entry,
    onCancel,
    onSubmit,
}) => {
    const hasDeduction = Number(entry?.deduction) > 0;

    return (
        <Modal
            open={open}
            onCancel={onCancel}
            footer={null}
            centered
            width={520}
            title={null}
            destroyOnClose
            styles={{ content: { padding: 24, borderRadius: 24, overflow: 'hidden' } }}
        >
            <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-1">
                    <Text className="text-valueText font-bold text-lg">Raise a Dispute</Text>
                    <Text className="text-titleText text-sm">
                        Submit your dispute for HR review
                    </Text>
                </div>

                {entry && (
                    <div className="flex flex-col gap-2">
                        <Text className="text-titleText text-xs font-medium">
                            Deduction Details
                        </Text>
                        <div className="bg-bgGray rounded-xl border border-gray-100 grid grid-cols-3 divide-x divide-gray-200">
                            <div className="flex flex-col items-center gap-1 py-4 px-2">
                                <Text className="text-xs text-titleText">Date</Text>
                                <Text className="text-sm font-semibold text-valueText">
                                    {entry.date}
                                </Text>
                            </div>
                            <div className="flex flex-col items-center gap-1 py-4 px-2">
                                <Text className="text-xs text-titleText">Category</Text>
                                <Text className="text-sm font-semibold text-valueText text-center">
                                    {entry.category}
                                </Text>
                            </div>
                            <div className="flex flex-col items-center gap-1 py-4 px-2">
                                <Text className="text-xs text-titleText">Deduction</Text>
                                <Text
                                    className={`text-sm font-semibold ${hasDeduction ? 'text-textRed' : 'text-valueText'}`}
                                >
                                    {hasDeduction
                                        ? `-${entry.deduction} ${entry.leaveType}`
                                        : 'No deduction'}
                                </Text>
                            </div>
                        </div>
                    </div>
                )}

                {entry && (
                    <Formik
                        initialValues={buildInitialValues(entry)}
                        validationSchema={buildValidationSchema(entry.rawDate)}
                        enableReinitialize
                        onSubmit={async (values, { resetForm }) => {
                            const reason = `${values.reason} — ${values.description}`;
                            // Only times that differ from the record are sent as corrections.
                            const times: DisputeTimes = {};
                            if (values.checkIn && values.checkIn !== toHHmm(entry.currentCheckIn)) {
                                times.requestedCheckIn = atTime(
                                    entry.rawDate,
                                    values.checkIn
                                ).toISOString();
                            }
                            if (
                                values.checkOut &&
                                values.checkOut !== toHHmm(entry.currentCheckOut)
                            ) {
                                times.requestedCheckOut = atTime(
                                    entry.rawDate,
                                    values.checkOut
                                ).toISOString();
                            }
                            const ok = await onSubmit(reason, times);
                            if (ok) resetForm();
                        }}
                    >
                        {({ isSubmitting, handleSubmit }) => (
                            <Form
                                onFinish={handleSubmit}
                                layout="vertical"
                                className="flex flex-col gap-4 [&_.ant-form-item]:!mb-0"
                            >
                                <div className="flex flex-col gap-2">
                                    <Text className="text-titleText text-xs font-medium">
                                        Attendance Times
                                    </Text>
                                    <div className="bg-bgGray rounded-xl border border-gray-100 grid grid-cols-2 divide-x divide-gray-200">
                                        <div className="flex flex-col items-center gap-1 py-3 px-2">
                                            <Text className="text-xs text-titleText">
                                                Current Check-in
                                            </Text>
                                            <Text className="text-sm font-semibold text-valueText">
                                                {formatTime(entry.currentCheckIn)}
                                            </Text>
                                        </div>
                                        <div className="flex flex-col items-center gap-1 py-3 px-2">
                                            <Text className="text-xs text-titleText">
                                                Current Check-out
                                            </Text>
                                            <Text className="text-sm font-semibold text-valueText">
                                                {formatTime(entry.currentCheckOut)}
                                            </Text>
                                        </div>
                                    </div>
                                    <div className="flex gap-3">
                                        <TimeField name="checkIn" label="New Check-in" />
                                        <TimeField name="checkOut" label="New Check-out" />
                                    </div>
                                </div>
                                <SelectInput
                                    name="reason"
                                    label="Reason for Dispute"
                                    placeholder="Select a reason"
                                    options={reasonOptions}
                                    isRequired
                                />
                                <TextAreaInput
                                    name="description"
                                    label="Additional Details"
                                    placeholder="Describe why you believe this deduction is incorrect..."
                                    isRequired
                                    maxLength={200}
                                />
                                <div className="flex gap-3">
                                    <Button
                                        size="large"
                                        onClick={onCancel}
                                        className="flex-1 rounded-lg font-medium"
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        danger
                                        size="large"
                                        htmlType="submit"
                                        loading={isSubmitting}
                                        className="flex-1 rounded-lg font-medium text-brandColor border-brandColor"
                                    >
                                        Submit Dispute
                                    </Button>
                                </div>
                            </Form>
                        )}
                    </Formik>
                )}
            </div>
        </Modal>
    );
};

export default RaiseDisputeModal;
