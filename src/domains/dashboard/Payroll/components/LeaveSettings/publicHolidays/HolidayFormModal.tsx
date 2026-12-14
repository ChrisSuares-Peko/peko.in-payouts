import { useState } from 'react';

import { Alert, Button, DatePicker, Flex, Input, Modal, Typography } from 'antd';

import {
    EMPTY_HOLIDAY,
    hasStarted,
    HolidayErrors,
    plural,
    toDay,
    toIso,
    validateHoliday,
} from './holidayText';
import { HolidayInput } from '../../../api/publicHolidays';
import { Field } from '../leaveTypes/LeaveTypeFields';

type HolidayFormModalProps = {
    title: string;
    initial?: HolidayInput | null;
    // Today as YYYY-MM-DD (from the server, Indian date).
    today: string;
    saving: boolean;
    okText?: string;
    // Shown above the form, e.g. a bulk upload row's problems.
    problems?: string[];
    onCancel: () => void;
    // Resolve to false to keep the popup open (the server refused it).
    onSubmit: (input: HolidayInput) => Promise<unknown>;
};

// Add holiday / Edit holiday — also used to fix a row in the bulk upload review.
const HolidayFormModal = ({
    title,
    initial,
    today,
    saving,
    okText = 'Save',
    problems,
    onCancel,
    onSubmit,
}: HolidayFormModalProps) => {
    const [values, setValues] = useState<HolidayInput>(initial ?? EMPTY_HOLIDAY);
    const [errors, setErrors] = useState<HolidayErrors>({});

    const set = (key: keyof HolidayInput, value: string) => {
        setValues(prev => ({ ...prev, [key]: value }));
        setErrors(prev => ({ ...prev, [key]: undefined }));
    };

    const start = toDay(values.from);
    const end = toDay(values.to);
    const now = toDay(today);
    const started = hasStarted(values.from, today);
    // The saved reminder may already be in the past (it was sent); it can still be kept.
    const savedReminder = toDay(initial?.reminder);
    const reminderMin =
        savedReminder && now && savedReminder.isBefore(now, 'day') ? savedReminder : now;
    const days = start ? (end ?? start).diff(start, 'day') + 1 : 0;

    const handleSubmit = async () => {
        const found = validateHoliday(values, today, initial);
        setErrors(found);
        if (Object.values(found).some(Boolean)) return;
        // A one-day holiday: To is the same as From.
        await onSubmit({
            ...values,
            name: values.name.trim(),
            to: values.to || values.from,
            reminder: started ? '' : values.reminder,
        });
    };

    return (
        <Modal
            open
            title={title}
            onCancel={onCancel}
            destroyOnClose
            width={480}
            footer={[
                <Button key="cancel" onClick={onCancel} disabled={saving}>
                    Cancel
                </Button>,
                <Button key="save" type="primary" danger loading={saving} onClick={handleSubmit}>
                    {okText}
                </Button>,
            ]}
        >
            <Flex vertical gap={14} className="mt-4">
                {problems && problems.length > 0 && (
                    <Alert type="error" showIcon message={problems.join('. ')} />
                )}
                <Field label="Holiday name" error={errors.name}>
                    <Input
                        value={values.name}
                        maxLength={80}
                        placeholder="e.g. Diwali"
                        onChange={event => set('name', event.target.value)}
                    />
                </Field>
                <Flex gap={12} wrap="wrap">
                    <div className="min-w-[180px] flex-1">
                        <Field label="From" error={errors.from}>
                            <DatePicker
                                className="w-full"
                                format="DD/MM/YYYY"
                                value={start}
                                onChange={day => {
                                    const iso = toIso(day);
                                    setValues(prev => ({
                                        ...prev,
                                        from: iso,
                                        // Keep the range valid: a one-day holiday by default.
                                        to:
                                            !prev.to ||
                                            (day && toDay(prev.to)?.isBefore(day, 'day'))
                                                ? iso
                                                : prev.to,
                                    }));
                                    setErrors(prev => ({
                                        ...prev,
                                        from: undefined,
                                        to: undefined,
                                    }));
                                }}
                            />
                        </Field>
                    </div>
                    <div className="min-w-[180px] flex-1">
                        <Field
                            label="To"
                            tip="Same as From for a one-day holiday. Use a range for holidays like Diwali that run over several days."
                            error={errors.to}
                        >
                            <DatePicker
                                className="w-full"
                                format="DD/MM/YYYY"
                                value={end}
                                minDate={start ?? undefined}
                                onChange={day => set('to', toIso(day))}
                            />
                        </Field>
                    </div>
                </Flex>
                {days > 1 && (
                    <Typography.Text type="secondary" className="-mt-2 text-xs">
                        {plural(days, 'day')}
                    </Typography.Text>
                )}
                <Field
                    label="Reminder date"
                    tip="The day employees get the holiday reminder email. It can be any day from today up to the first day of the holiday."
                    error={errors.reminder}
                >
                    {started ? (
                        <Typography.Text type="secondary" className="text-sm">
                            Already started: no reminder needed.
                        </Typography.Text>
                    ) : (
                        <DatePicker
                            className="w-full"
                            format="DD/MM/YYYY"
                            placeholder="Pick the reminder date"
                            value={toDay(values.reminder)}
                            minDate={reminderMin ?? undefined}
                            maxDate={start ?? undefined}
                            onChange={day => set('reminder', toIso(day))}
                        />
                    )}
                </Field>
            </Flex>
        </Modal>
    );
};

export default HolidayFormModal;
