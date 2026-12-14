import React, { useEffect, useMemo, useRef, useState } from 'react';

import { CloseOutlined } from '@ant-design/icons';
import {
    Alert,
    Button,
    ConfigProvider,
    DatePicker,
    Drawer,
    Flex,
    Grid,
    Input,
    Radio,
    Select,
    Typography,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';

import { ESS_LEAVE_THEME } from '@src/domains/employee/components/leave/essLeaveTheme';
import LeaveDocumentPicker from '@src/domains/employee/components/leave/LeaveDocumentPicker';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    HrLeaveInput,
    HrLeaveOption,
    HrLeavePreview,
    addHrLeave,
    previewHrLeave,
} from '../../api/leaveApis/hrAddLeave';
import { useGetEmployee } from '../../hooks/dashboardHooks/useGetEmployeeApi';

const { Text } = Typography;

// Payroll → Leave › Add leave, as in the prototype: Employee → dates → the days they count →
// Full days / first half / second half → leave type with that employee's balance → (per-event
// types: event date, and for Maternity which child) → note. Every change is checked live on
// the server (the same checks as the employee form); the leave is saved approved, "Added by HR".

type Props = {
    open: boolean;
    onClose: () => void;
    onAdded: () => void;
    // Salary profile → Leave summary: the employee is already chosen.
    employeeId?: string | null;
};

type DayType = 'FULL' | 'FIRST_HALF' | 'SECOND_HALF';
const DRAWER_WIDTH = 520;
const fmt = (value: Dayjs | null) => (value ? value.format('YYYY-MM-DD') : undefined);
const daysWord = (n: number) => `${Math.round(n * 100) / 100} ${n === 1 ? 'day' : 'days'}`;

const optionLabel = (option: HrLeaveOption) => {
    if (option.kind === 'UNPAID') return 'Loss of pay';
    if (option.notAvailable) return `${option.label} · not available on probation`;
    if (option.kind === 'EVENT')
        return `${option.label} · ${daysWord(option.eventDays ?? 0)} per event`;
    return `${option.label} · ${Math.round((option.available ?? 0) * 100) / 100} available`;
};

const Field = ({
    label,
    required = false,
    children,
}: {
    label: string;
    required?: boolean;
    children: React.ReactNode;
}) => (
    <Flex vertical gap={6}>
        <Text className="text-sm text-valueText">
            {label}
            {required && <span className="text-brandPrimary"> *</span>}
        </Text>
        {children}
    </Flex>
);

const AddLeaveDrawer = ({ open, onClose, onAdded, employeeId: presetEmployee = null }: Props) => {
    const dispatch = useAppDispatch();
    const screens = Grid.useBreakpoint();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const { employeesWithoutLastWorkingDay, data: allEmployees } = useGetEmployee();
    const [employeeId, setEmployeeId] = useState<string | null>(presetEmployee);
    const [start, setStart] = useState<Dayjs | null>(null);
    const [end, setEnd] = useState<Dayjs | null>(null);
    const [dayType, setDayType] = useState<DayType>('FULL');
    const [typeValue, setTypeValue] = useState<string | null>(null);
    const [eventDate, setEventDate] = useState<Dayjs | null>(null);
    const [child, setChild] = useState<'FIRST' | 'SECOND' | 'THIRD_PLUS' | null>(null);
    const [note, setNote] = useState('');
    // Optional attachment (HR is recording leave, so it's never required).
    const [attachment, setAttachment] = useState<HrLeaveInput['supportingDoc'] | null>(null);
    const [preview, setPreview] = useState<HrLeavePreview | null>(null);
    const [checking, setChecking] = useState(false);
    const [saving, setSaving] = useState(false);
    const latest = useRef(0);

    const scope = { userType: role, userId: id };
    const people = (presetEmployee ? allEmployees : employeesWithoutLastWorkingDay).map(
        employee => ({
            value: employee.id,
            label: `${employee.personalInformation?.fullName} · ${employee.employeeInformation?.employeeId ?? ''}`.trim(),
        })
    );
    const options = preview?.options || [];
    const chosen = options.find(option => option.value === typeValue) || null;
    const isEvent = chosen?.kind === 'EVENT';
    const halfAllowed = !chosen || chosen.halfDayAllowed;

    const input: HrLeaveInput = useMemo(
        () => ({
            typeOfLeave: typeValue && typeValue !== 'UNPAID' ? typeValue : undefined,
            isUnpaidLeave: typeValue === 'UNPAID' || undefined,
            start: fmt(start),
            end: fmt(end),
            halfDaySelection: dayType === 'FULL' || isEvent ? undefined : dayType,
            eventDate: isEvent ? fmt(eventDate) : undefined,
            maternityChild: isEvent && chosen?.isMaternity && child ? child : undefined,
            notes: note.trim() || undefined,
        }),
        [typeValue, start, end, dayType, isEvent, eventDate, chosen, child, note]
    );

    // Live check (debounced); only the latest answer counts.
    // The note doesn't change the check, so typing it doesn't ask the server again.
    const checked: HrLeaveInput = { ...input, notes: undefined };
    const checkKey = JSON.stringify({ employeeId, checked });
    useEffect(() => {
        if (!open || !employeeId) return undefined;
        const ticket = latest.current + 1;
        latest.current = ticket;
        setChecking(true);
        const timer = setTimeout(async () => {
            try {
                const answer = await previewHrLeave(scope, employeeId, checked);
                if (latest.current === ticket) setPreview(answer);
            } catch {
                if (latest.current === ticket) setPreview(null);
            } finally {
                if (latest.current === ticket) setChecking(false);
            }
        }, 350);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, checkKey]);

    // A type without half days goes back to full days; per-event fields clear for other types.
    useEffect(() => {
        if (chosen && !chosen.halfDayAllowed && dayType !== 'FULL') setDayType('FULL');
        if (!isEvent) {
            setEventDate(null);
            setChild(null);
        }
    }, [chosen, dayType, isEvent]);

    const pickEmployee = (value: string) => {
        setEmployeeId(value);
        setTypeValue(null);
        setPreview(null);
    };

    let duration = 'Pick the dates to see the duration.';
    if (start && end && preview) {
        if (preview.datesWorkingDays === 0 && chosen?.countIn !== 'CALENDAR')
            duration = 'Those dates are all weekly offs or public holidays.';
        else if (chosen && preview.days) {
            const unit = preview.countIn === 'CALENDAR' ? 'calendar' : 'working';
            const counted =
                preview.countIn === 'CALENDAR'
                    ? (preview.calendarDays ?? preview.days)
                    : (preview.workingDays ?? preview.days);
            const base = input.halfDaySelection
                ? `${counted} half day${counted === 1 ? '' : 's'} = ${daysWord(preview.days)}`
                : `${counted} ${unit} day${counted === 1 ? '' : 's'}`;
            duration = preview.sandwichDays
                ? `${base} + ${daysWord(preview.sandwichDays)} off in between`
                : base;
        } else if (preview.datesWorkingDays !== null) {
            duration = `${preview.datesWorkingDays} working day${preview.datesWorkingDays === 1 ? '' : 's'}`;
        }
    }

    const complete =
        !!employeeId &&
        !!start &&
        !!end &&
        !!typeValue &&
        (!isEvent || (!!eventDate && (!chosen?.isMaternity || !!child)));
    let balance: { text: string; danger: boolean } | null = null;
    if (
        complete &&
        preview &&
        chosen?.kind === 'YEARLY' &&
        preview.available !== null &&
        preview.after !== null
    ) {
        balance = {
            text: `${chosen.label}: ${Math.round(preview.available * 100) / 100} available now · ${Math.round(preview.after * 100) / 100} after this`,
            danger: !preview.ok,
        };
    }
    const eventLine =
        isEvent && preview?.event
            ? `${daysWord(preview.event.entitlement)} for this event${preview.event.latest ? ` · starts ${dayjs(preview.event.latest).format('ddd D MMM')} at the latest` : ''}`
            : null;

    const save = async () => {
        if (!employeeId || !complete) return;
        setSaving(true);
        try {
            const message = await addHrLeave(scope, employeeId, {
                ...input,
                supportingDoc: attachment || undefined,
            });
            dispatch(showToast({ description: message || 'Leave added', variant: 'success' }));
            onAdded();
        } catch (error: any) {
            dispatch(
                showToast({
                    description: error?.response?.data?.message || 'The leave couldn’t be added.',
                    variant: 'error',
                })
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <ConfigProvider theme={ESS_LEAVE_THEME}>
            <Drawer
                open={open}
                title="Add leave"
                width={screens.xs ? '100%' : DRAWER_WIDTH}
                onClose={onClose}
                closable={false}
                extra={
                    <Button
                        type="text"
                        size="small"
                        icon={<CloseOutlined />}
                        aria-label="Close"
                        onClick={onClose}
                    />
                }
                styles={{
                    header: { padding: '16px 24px' },
                    body: { padding: '16px 24px' },
                    footer: { padding: '12px 24px' },
                }}
                destroyOnClose
                footer={
                    <Flex justify="flex-end" gap={8}>
                        <Button onClick={onClose}>Cancel</Button>
                        <Button
                            type="primary"
                            loading={saving}
                            disabled={!complete || !preview?.ok || checking}
                            onClick={save}
                        >
                            Add leave
                        </Button>
                    </Flex>
                }
            >
                <Flex vertical gap={16}>
                    <Field label="Employee" required>
                        <Select
                            showSearch
                            optionFilterProp="label"
                            placeholder="Pick an employee"
                            value={employeeId ?? undefined}
                            disabled={!!presetEmployee}
                            options={people}
                            onChange={pickEmployee}
                            aria-label="Employee"
                        />
                    </Field>

                    <Flex gap={12}>
                        <div className="flex-1">
                            <Field label="Start date" required>
                                <DatePicker
                                    className="w-full"
                                    format="D MMM YYYY"
                                    value={start}
                                    disabled={!employeeId}
                                    placeholder={
                                        employeeId ? 'Start date' : 'Pick an employee first'
                                    }
                                    onChange={value => {
                                        setStart(value);
                                        if (value && (!end || end.isBefore(value, 'day')))
                                            setEnd(value);
                                    }}
                                />
                            </Field>
                        </div>
                        <div className="flex-1">
                            <Field label="End date" required>
                                <DatePicker
                                    className="w-full"
                                    format="D MMM YYYY"
                                    value={end}
                                    disabled={!employeeId}
                                    disabledDate={day => !!start && day.isBefore(start, 'day')}
                                    onChange={setEnd}
                                />
                            </Field>
                        </div>
                    </Flex>
                    <Text type="secondary" className="-mt-2 text-xs">
                        {duration}
                    </Text>

                    {!isEvent && (
                        <Field label="Day type">
                            <Radio.Group
                                optionType="button"
                                value={dayType}
                                onChange={event => setDayType(event.target.value)}
                                options={[
                                    { label: 'Full days', value: 'FULL' },
                                    {
                                        label: 'First half of each day',
                                        value: 'FIRST_HALF',
                                        disabled: !halfAllowed,
                                    },
                                    {
                                        label: 'Second half of each day',
                                        value: 'SECOND_HALF',
                                        disabled: !halfAllowed,
                                    },
                                ]}
                            />
                        </Field>
                    )}

                    <Field label="Leave type" required>
                        <Select
                            placeholder={
                                employeeId ? 'Pick a leave type' : 'Pick an employee first'
                            }
                            value={typeValue ?? undefined}
                            disabled={!employeeId}
                            loading={!!employeeId && !preview && checking}
                            options={options.map(option => ({
                                value: option.value,
                                label: optionLabel(option),
                                disabled: option.notAvailable,
                            }))}
                            onChange={setTypeValue}
                            aria-label="Leave type"
                        />
                        {balance && (
                            <Text
                                type={balance.danger ? 'danger' : 'secondary'}
                                className="text-xs"
                            >
                                {balance.text}
                            </Text>
                        )}
                    </Field>

                    {isEvent && (
                        <>
                            <Field label={chosen?.eventDateLabel || 'Event date'} required>
                                <DatePicker
                                    className="w-full"
                                    format="D MMM YYYY"
                                    value={eventDate}
                                    onChange={setEventDate}
                                />
                            </Field>
                            {chosen?.isMaternity && (
                                <Field label="Which child is this?" required>
                                    <Radio.Group
                                        optionType="button"
                                        value={child}
                                        onChange={event => setChild(event.target.value)}
                                        options={[
                                            { label: 'First child', value: 'FIRST' },
                                            { label: 'Second child', value: 'SECOND' },
                                            { label: 'Third or later', value: 'THIRD_PLUS' },
                                        ]}
                                    />
                                </Field>
                            )}
                            {eventLine && (
                                <Text type="secondary" className="-mt-2 text-xs">
                                    {eventLine}
                                </Text>
                            )}
                        </>
                    )}

                    <Field label="Note">
                        <Input.TextArea
                            rows={3}
                            maxLength={500}
                            value={note}
                            placeholder="Add a short note."
                            onChange={event => setNote(event.target.value)}
                        />
                    </Field>

                    <Field label="Attachment (optional)">
                        <LeaveDocumentPicker
                            value={attachment ?? null}
                            onChange={setAttachment}
                            onError={message =>
                                dispatch(showToast({ description: message, variant: 'error' }))
                            }
                        />
                    </Field>

                    {complete && preview && !preview.ok && preview.message && (
                        <Alert type="error" showIcon message={preview.message} />
                    )}
                    <Text type="secondary" className="text-xs">
                        Added straight away as approved leave, marked “Added by HR”. The balance,
                        attendance and pay update, and the employee gets an email.
                    </Text>
                </Flex>
            </Drawer>
        </ConfigProvider>
    );
};

export default AddLeaveDrawer;
