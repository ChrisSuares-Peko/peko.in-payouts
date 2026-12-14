import { useState } from 'react';

import {
    Alert,
    Button,
    ConfigProvider,
    Divider,
    Drawer,
    Flex,
    Input,
    InputNumber,
    Radio,
    Select,
    Switch,
    Tooltip,
    Typography,
} from 'antd';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import useScreenSize from '@src/hooks/useScreenSize';

import { Field, InfoTip, SectionTitle } from './LeaveTypeFields';
import {
    daysText,
    eventDateLabelOf,
    inputOf,
    isMaternity,
    MATERNITY_HEADCOUNT_LIMIT,
    MATERNITY_MAX_WEEKS_BEFORE,
    MATERNITY_MAX_WEEKS_BEFORE_THIRD,
    MATERNITY_MIN,
    NEW_LEAVE_TYPE,
    startWindowExample,
    TRIGGERS,
    validateInput,
    YEAR_END_OPTIONS,
    yearEndChoiceOf,
    yearEndFromChoice,
} from './leaveTypeText';
import {
    CreditMethod,
    EventTrigger,
    LeaveType,
    LeaveTypeInput,
    MaternityRules,
} from '../../../api/leaveTypes';
import { LEAVE_SETTINGS_THEME } from '../leaveSettingsTheme';

type LeaveTypeDrawerProps = {
    open: boolean;
    // null = Add leave type
    type: LeaveType | null;
    maternityRequired: boolean;
    headcount: number;
    inAbsenceLadder: boolean;
    saving: boolean;
    onClose: () => void;
    onSave: (input: LeaveTypeInput) => Promise<unknown>;
    onToggleActive: (isActive: boolean) => Promise<unknown>;
};

const CREDIT_OPTIONS: { value: CreditMethod; label: string }[] = [
    { value: 'ALL_AT_ONCE', label: 'All at once' },
    { value: 'MONTHLY', label: 'Monthly' },
    { value: 'DAILY', label: 'Daily' },
];

const DEFAULT_MATERNITY: MaternityRules = {
    firstChildDays: MATERNITY_MIN.firstChildDays,
    secondChildDays: MATERNITY_MIN.secondChildDays,
    thirdChildDays: MATERNITY_MIN.thirdChildDays,
    weeksBefore: MATERNITY_MAX_WEEKS_BEFORE,
    weeksAfter: 0,
};

// InputNumber gives null for an empty box; keep numbers whole where the rule needs it.
const whole = (value: number | null) => (value === null ? null : Math.round(value));

const LeaveTypeDrawer = ({
    open,
    type,
    maternityRequired,
    headcount,
    inAbsenceLadder,
    saving,
    onClose,
    onSave,
    onToggleActive,
}: LeaveTypeDrawerProps) => {
    const { md } = useScreenSize();
    const maternity = isMaternity(type);
    const [values, setValues] = useState<LeaveTypeInput>(() => {
        if (!type) return NEW_LEAVE_TYPE;
        const input = inputOf(type);
        return maternity ? { ...input, maternity: input.maternity ?? DEFAULT_MATERNITY } : input;
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [toggling, setToggling] = useState(false);

    const set = <K extends keyof LeaveTypeInput>(key: K, value: LeaveTypeInput[K]) => {
        setValues(prev => ({ ...prev, [key]: value }));
        setErrors(prev => ({ ...prev, [key]: '' }));
    };
    const setMaternity = (key: keyof MaternityRules, value: number | null) => {
        setValues(prev => ({
            ...prev,
            maternity: { ...(prev.maternity ?? DEFAULT_MATERNITY), [key]: whole(value) ?? 0 },
        }));
        setErrors(prev => ({ ...prev, [key]: '' }));
    };

    const save = async () => {
        await onSave(values);
        setConfirmOpen(false);
    };

    const handleSave = () => {
        const found = validateInput(values, maternity);
        setErrors(found);
        if (Object.values(found).some(Boolean)) return;
        // A used type: say who it affects before changing it.
        if (type?.isUsed) {
            setConfirmOpen(true);
            return;
        }
        save();
    };

    const handleToggle = async () => {
        if (!type) return;
        setToggling(true);
        await onToggleActive(!type.isActive);
        setToggling(false);
    };

    const yearly = !maternity && values.kind === 'YEARLY';
    const perEvent = !maternity && values.kind === 'EVENT';
    const daysPerYear = values.daysPerYear ?? 0;
    const yearEndChoice = yearEndChoiceOf(values.yearEndRule, values.carryForwardExcess);
    const carries = values.yearEndRule === 'CARRY_FORWARD';
    const m = values.maternity ?? DEFAULT_MATERNITY;
    const nameLocked = maternity || !!type?.isUsed;
    const disableLocked = maternity && maternityRequired && !!type?.isActive;

    const footer = (
        <Flex justify="space-between" align="center" gap={8} wrap="wrap">
            <div>
                {type && (
                    <Flex align="center" gap={6}>
                        <Tooltip
                            title={
                                disableLocked
                                    ? `Maternity leave is required by law with more than ${MATERNITY_HEADCOUNT_LIMIT} employees, so it can't be disabled.`
                                    : undefined
                            }
                        >
                            <Button
                                danger={type.isActive}
                                onClick={handleToggle}
                                loading={toggling}
                                disabled={disableLocked || saving}
                            >
                                {type.isActive ? 'Disable leave type' : 'Enable leave type'}
                            </Button>
                        </Tooltip>
                        <InfoTip
                            label="About disabling"
                            title="Applies straight away. Disabling hides this type from employees without deleting it: balances and past leave stay. Enable it again any time."
                        />
                    </Flex>
                )}
            </div>
            <Flex gap={8}>
                <Button onClick={onClose} disabled={saving}>
                    Cancel
                </Button>
                <Button type="primary" danger onClick={handleSave} loading={saving && !confirmOpen}>
                    Save
                </Button>
            </Flex>
        </Flex>
    );

    return (
        <ConfigProvider theme={LEAVE_SETTINGS_THEME}>
            <Drawer
                open={open}
                onClose={onClose}
                placement="right"
                width={md ? 480 : '100%'}
                destroyOnClose
                title={type ? `Edit ${type.name}` : 'Add leave type'}
                footer={footer}
            >
                <Flex vertical gap={16}>
                    {maternity && (
                        <Alert
                            type="info"
                            showIcon
                            message={
                                <Flex align="center" gap={6}>
                                    <Typography.Text strong>Statutory leave</Typography.Text>
                                    <InfoTip
                                        label="About statutory maternity leave"
                                        title="Every company has Maternity. Its numbers follow the Code on Social Security, 2020: you can be more generous than the law, never less. It can't be deleted or renamed."
                                    />
                                </Flex>
                            }
                        />
                    )}
                    {type && !type.isActive && (
                        <Alert
                            type="warning"
                            showIcon
                            message="Inactive: hidden from employees. Balances and past leave are kept."
                        />
                    )}
                    {type && inAbsenceLadder && (
                        <Alert
                            type="info"
                            showIcon
                            message="Absent and late days (ESS Settings) are deducted from this type. Disabling it doesn't take it off that list."
                        />
                    )}

                    <Field
                        label="Name"
                        tip="What employees see when they apply, e.g. Annual, Sick, Bereavement leave. A type that has been used keeps its name."
                        error={errors.name}
                    >
                        <Input
                            value={values.name}
                            maxLength={50}
                            placeholder="e.g. Bereavement leave"
                            disabled={nameLocked}
                            onChange={event => set('name', event.target.value)}
                        />
                    </Field>

                    {!maternity && (
                        <>
                            <Field
                                label="Kind"
                                tip="Yearly balance: days credited over the leave cycle (annual, casual, sick). Per event: leave for an event such as a birth, adoption or surgery, with no yearly balance."
                                extra={
                                    type?.isUsed
                                        ? 'Leave already applied stays as it is; a new kind applies to new requests.'
                                        : undefined
                                }
                            >
                                <Radio.Group
                                    optionType="button"
                                    value={values.kind}
                                    onChange={event => set('kind', event.target.value)}
                                    options={[
                                        { value: 'YEARLY', label: 'Yearly balance' },
                                        { value: 'EVENT', label: 'Per event' },
                                    ]}
                                />
                            </Field>
                            <Field
                                label="Count leave in"
                                tip="Working days skip weekly offs and public holidays. Calendar days count every day in the range, as statutory leave does."
                            >
                                <Radio.Group
                                    optionType="button"
                                    value={values.countIn}
                                    onChange={event => set('countIn', event.target.value)}
                                    options={[
                                        { value: 'WORKING', label: 'Working days' },
                                        { value: 'CALENDAR', label: 'Calendar days' },
                                    ]}
                                />
                            </Field>
                            <Field
                                label="Applicable gender"
                                tip="Only employees of this gender see the leave type."
                            >
                                <Radio.Group
                                    optionType="button"
                                    value={values.applicableGender}
                                    onChange={event => set('applicableGender', event.target.value)}
                                    options={[
                                        { value: 'ALL', label: 'All' },
                                        { value: 'FEMALE', label: 'Female' },
                                        { value: 'MALE', label: 'Male' },
                                    ]}
                                />
                            </Field>
                        </>
                    )}

                    {yearly && (
                        <>
                            <Divider className="my-0" />
                            <Field
                                label="Days per year"
                                tip="Days of this leave in a full leave cycle. Joiners and leavers get a pro-rated share (a month counts if they join on or before the 15th, or leave on or after it)."
                                extra={
                                    daysPerYear > 0
                                        ? `${daysText(daysPerYear / 12)} a month`
                                        : undefined
                                }
                                error={errors.daysPerYear}
                            >
                                <InputNumber
                                    min={0.5}
                                    max={366}
                                    step={0.5}
                                    className="w-40"
                                    value={values.daysPerYear}
                                    onChange={value => set('daysPerYear', value)}
                                />
                            </Field>

                            <SectionTitle
                                title="1 · During probation"
                                tip="New joiners on probation follow this rule until HR marks them Active. There's no probation length to set here."
                            />
                            <Field
                                label="Can employees on probation use it?"
                                tip="No: nothing is credited until HR marks the employee Active."
                            >
                                <Radio.Group
                                    optionType="button"
                                    value={values.probationCredit === 'NONE' ? 'NO' : 'YES'}
                                    onChange={event =>
                                        set(
                                            'probationCredit',
                                            event.target.value === 'NO' ? 'NONE' : 'MONTHLY'
                                        )
                                    }
                                    options={[
                                        { value: 'YES', label: 'Yes' },
                                        { value: 'NO', label: 'No' },
                                    ]}
                                />
                            </Field>
                            {values.probationCredit !== 'NONE' && (
                                <Field label="How it's credited during probation">
                                    <Radio.Group
                                        optionType="button"
                                        value={values.probationCredit}
                                        onChange={event =>
                                            set('probationCredit', event.target.value)
                                        }
                                        options={[
                                            { value: 'MONTHLY', label: 'Monthly' },
                                            { value: 'DAILY', label: 'Daily' },
                                            { value: 'ALL_AT_ONCE', label: 'All at once' },
                                        ]}
                                    />
                                </Field>
                            )}

                            <SectionTitle
                                title="2 · After probation"
                                tip="Regular employees. The day of the month for monthly credits (and the time for daily ones) is set in Configuration › Credit date."
                            />
                            <Field
                                label="How it's credited"
                                tip={`All at once: the full year's days on the first day of the cycle. Monthly: ${daysText(daysPerYear / 12)} each month. Daily: about ${daysText(daysPerYear / 12)} a month, a little every day.`}
                            >
                                <Radio.Group
                                    optionType="button"
                                    value={values.creditMethod}
                                    onChange={event => set('creditMethod', event.target.value)}
                                    options={CREDIT_OPTIONS}
                                />
                            </Field>
                            <Field
                                label="At the end of the leave cycle"
                                tip="Runs automatically on the last working day of the cycle. Carry forward moves unused days into the next cycle up to the limit; above it, days lapse or are paid out by payroll."
                                error={errors.carryForwardLimit}
                            >
                                <Radio.Group
                                    value={yearEndChoice}
                                    onChange={event => {
                                        const next = yearEndFromChoice(event.target.value);
                                        setValues(prev => ({
                                            ...prev,
                                            ...next,
                                            carryForwardLimit:
                                                next.yearEndRule === 'CARRY_FORWARD'
                                                    ? (prev.carryForwardLimit ?? prev.daysPerYear)
                                                    : prev.carryForwardLimit,
                                        }));
                                        setErrors(prev => ({ ...prev, carryForwardLimit: '' }));
                                    }}
                                >
                                    <Flex vertical gap={8}>
                                        {YEAR_END_OPTIONS.map(option => (
                                            <Radio key={option.value} value={option.value}>
                                                {option.label}
                                            </Radio>
                                        ))}
                                    </Flex>
                                </Radio.Group>
                                {carries && (
                                    <Flex align="center" gap={8} className="mt-1">
                                        <Typography.Text className="text-sm">
                                            Carry forward up to
                                        </Typography.Text>
                                        <InputNumber
                                            min={0.5}
                                            max={366}
                                            step={0.5}
                                            className="w-24"
                                            aria-label="Carry forward up to"
                                            value={values.carryForwardLimit}
                                            onChange={value => set('carryForwardLimit', value)}
                                        />
                                        <Typography.Text className="text-sm">days</Typography.Text>
                                    </Flex>
                                )}
                            </Field>

                            <SectionTitle
                                title="3 · When an employee leaves"
                                tip="Leave is pro-rated to the last working day. Full and final settlement is a later module: this records the rule only."
                            />
                            <Field label="Unused leave">
                                <Radio.Group
                                    value={values.onLeaving}
                                    onChange={event => set('onLeaving', event.target.value)}
                                >
                                    <Flex vertical gap={8}>
                                        <Radio value="ENCASH">Encash</Radio>
                                        <Radio value="BRING_FORWARD">
                                            <Flex align="center" gap={6}>
                                                Shorten notice period
                                                <InfoTip
                                                    label="About shortening the notice period"
                                                    title="Unused days bring the last working day earlier, counted the way this type counts leave (Count leave in). Working days skip weekly offs and public holidays; calendar days count every day. Example: last working day Fri 18 Dec, 5 unused days. Working days: Fri 11 Dec. Calendar days: Sun 13 Dec."
                                                />
                                            </Flex>
                                        </Radio>
                                        <Radio value="LAPSE">Lapse</Radio>
                                    </Flex>
                                </Radio.Group>
                            </Field>

                            <SectionTitle title="Requests" />
                            <Flex align="center" gap={8}>
                                <Switch
                                    checked={values.halfDayAllowed}
                                    onChange={checked => set('halfDayAllowed', checked)}
                                    aria-label="Half days"
                                />
                                <Typography.Text className="text-sm">Half days</Typography.Text>
                                <InfoTip
                                    label="About half days"
                                    title="Off: the Apply form only offers full days for this type."
                                />
                            </Flex>
                            <Field
                                label="Supporting documents"
                                tip="When on, employees attach a document (e.g. a medical certificate) for leave longer than the number of days set; 0 = every request."
                                error={errors.documentAfterDays}
                            >
                                <Flex align="center" gap={8} wrap="wrap">
                                    <Switch
                                        checked={values.documentRequired}
                                        onChange={checked =>
                                            setValues(prev => ({
                                                ...prev,
                                                documentRequired: checked,
                                                documentAfterDays: checked
                                                    ? (prev.documentAfterDays ?? 2)
                                                    : prev.documentAfterDays,
                                            }))
                                        }
                                        aria-label="Supporting documents"
                                    />
                                    {values.documentRequired && (
                                        <>
                                            <Typography.Text className="text-sm">
                                                for leave longer than
                                            </Typography.Text>
                                            <InputNumber
                                                min={0}
                                                max={366}
                                                className="w-20"
                                                aria-label="Documents for leave longer than"
                                                value={values.documentAfterDays}
                                                onChange={value =>
                                                    set('documentAfterDays', whole(value))
                                                }
                                            />
                                            <Typography.Text className="text-sm">
                                                days
                                            </Typography.Text>
                                        </>
                                    )}
                                </Flex>
                            </Field>
                        </>
                    )}

                    {perEvent && (
                        <>
                            <Divider className="my-0" />
                            <SectionTitle
                                title="Per event"
                                tip="No yearly balance, accrual, carry forward or leaving rule. One request per event, taken in one go."
                            />
                            <Field
                                label="Triggered by"
                                tip="The event the leave is for. It decides the date employees are asked for."
                                extra={`Employees enter: ${eventDateLabelOf(values)}`}
                            >
                                <Select
                                    value={values.eventTrigger}
                                    onChange={(value: EventTrigger) => set('eventTrigger', value)}
                                    options={Object.entries(TRIGGERS).map(([value, trigger]) => ({
                                        value,
                                        label: trigger.label,
                                    }))}
                                />
                                {values.eventTrigger === 'OTHER' && (
                                    <Input
                                        value={values.eventDateLabel}
                                        maxLength={60}
                                        placeholder="Date asked on the request, e.g. Date of the move"
                                        aria-label="Event date label"
                                        onChange={event =>
                                            set('eventDateLabel', event.target.value)
                                        }
                                    />
                                )}
                            </Field>
                            <Field
                                label="Number of days"
                                tip="For one event, taken in one go, counted as set above (working or calendar days)."
                                error={errors.eventDays}
                            >
                                <Flex align="center" gap={8}>
                                    <InputNumber
                                        min={1}
                                        max={values.eventDaysUnit === 'WEEKS' ? 52 : 366}
                                        className="w-24"
                                        aria-label="Number of days"
                                        value={values.eventDays}
                                        onChange={value => set('eventDays', whole(value))}
                                    />
                                    <Radio.Group
                                        optionType="button"
                                        value={values.eventDaysUnit}
                                        onChange={event => set('eventDaysUnit', event.target.value)}
                                        options={[
                                            { value: 'DAYS', label: 'Days' },
                                            { value: 'WEEKS', label: 'Weeks' },
                                        ]}
                                    />
                                </Flex>
                            </Field>
                            <Field
                                label="When the leave can start"
                                tip={`The start date has to fall in this window around the event; empty = no limit on that side. ${startWindowExample(values.startWindowBefore, values.startWindowAfter, 'event')}`}
                            >
                                <Flex align="center" gap={8} wrap="wrap">
                                    <InputNumber
                                        min={0}
                                        max={366}
                                        className="w-20"
                                        aria-label="Days before the event"
                                        value={values.startWindowBefore}
                                        onChange={value => set('startWindowBefore', whole(value))}
                                    />
                                    <Typography.Text className="text-sm">
                                        days before to
                                    </Typography.Text>
                                    <InputNumber
                                        min={0}
                                        max={366}
                                        className="w-20"
                                        aria-label="Days after the event"
                                        value={values.startWindowAfter}
                                        onChange={value => set('startWindowAfter', whole(value))}
                                    />
                                    <Typography.Text className="text-sm">
                                        days after
                                    </Typography.Text>
                                </Flex>
                            </Field>
                            <Field label="Supporting documents">
                                <Flex vertical gap={6}>
                                    <Switch
                                        className="self-start"
                                        checked={values.documentRequired}
                                        onChange={checked => set('documentRequired', checked)}
                                        aria-label="Supporting documents"
                                    />
                                    {values.documentRequired && (
                                        <Input
                                            value={values.documentName}
                                            maxLength={120}
                                            placeholder="What to ask for, e.g. Birth certificate or adoption order"
                                            aria-label="What to ask for"
                                            onChange={event =>
                                                set('documentName', event.target.value)
                                            }
                                        />
                                    )}
                                </Flex>
                            </Field>
                        </>
                    )}

                    {maternity && (
                        <>
                            <Divider className="my-0" />
                            <Field
                                label="Offer maternity leave"
                                tip={`Required with more than ${MATERNITY_HEADCOUNT_LIMIT} current employees (people in Employees without a past leaving date): always on. With ${MATERNITY_HEADCOUNT_LIMIT} or fewer it's optional; turn it on or off with Enable / Disable leave type below. You have ${headcount}.`}
                            >
                                <Typography.Text className="text-sm">
                                    {maternityRequired
                                        ? `Required (${headcount} employees): always on`
                                        : `Optional (${headcount} employees): ${type?.isActive ? 'on' : 'off'}`}
                                </Typography.Text>
                            </Field>
                            <Field label="Triggered by">
                                <Typography.Text className="text-sm">
                                    Expected or actual date of delivery
                                </Typography.Text>
                            </Field>
                            <Field
                                label="Days of leave by child"
                                tip="Calendar days, from the start date in one go. Employees say which child it is when they apply; approvers check it."
                            >
                                <Flex vertical gap={8}>
                                    {(
                                        [
                                            ['firstChildDays', 'First child'],
                                            ['secondChildDays', 'Second child'],
                                            ['thirdChildDays', 'Third child or later'],
                                        ] as const
                                    ).map(([key, label]) => (
                                        <Flex key={key} vertical gap={2}>
                                            <Flex align="center" gap={8} wrap="wrap">
                                                <Typography.Text className="w-40 text-sm">
                                                    {label}
                                                </Typography.Text>
                                                <InputNumber
                                                    min={0}
                                                    max={366}
                                                    className="w-24"
                                                    aria-label={`${label} days`}
                                                    value={m[key]}
                                                    onChange={value => setMaternity(key, value)}
                                                />
                                                <Typography.Text
                                                    type="secondary"
                                                    className="text-xs"
                                                >
                                                    days · legal minimum {MATERNITY_MIN[key]}
                                                </Typography.Text>
                                            </Flex>
                                            {errors[key] && (
                                                <Typography.Text type="danger" className="text-xs">
                                                    {errors[key]}
                                                </Typography.Text>
                                            )}
                                        </Flex>
                                    ))}
                                </Flex>
                            </Field>
                            <Field
                                label="When the leave can start"
                                tip={`The law caps "before" at ${MATERNITY_MAX_WEEKS_BEFORE} weeks (${MATERNITY_MAX_WEEKS_BEFORE_THIRD} for the third child or later, applied automatically).`}
                                extra={startWindowExample(
                                    Math.min(m.weeksBefore, MATERNITY_MAX_WEEKS_BEFORE) * 7,
                                    m.weeksAfter * 7,
                                    'due date'
                                )}
                                error={errors.weeksBefore || errors.weeksAfter}
                            >
                                <Flex align="center" gap={8} wrap="wrap">
                                    <Typography.Text className="text-sm">From</Typography.Text>
                                    <InputNumber
                                        min={0}
                                        max={MATERNITY_MAX_WEEKS_BEFORE}
                                        className="w-20"
                                        aria-label="Weeks before the delivery date"
                                        value={m.weeksBefore}
                                        onChange={value => setMaternity('weeksBefore', value)}
                                    />
                                    <Typography.Text className="text-sm">
                                        weeks before the delivery date to
                                    </Typography.Text>
                                    <InputNumber
                                        min={0}
                                        max={52}
                                        className="w-20"
                                        aria-label="Weeks after the delivery date"
                                        value={m.weeksAfter}
                                        onChange={value => setMaternity('weeksAfter', value)}
                                    />
                                    <Typography.Text className="text-sm">
                                        weeks after it
                                    </Typography.Text>
                                </Flex>
                            </Field>
                            <Field label="Supporting documents">
                                <Flex vertical gap={6}>
                                    <Switch
                                        className="self-start"
                                        checked={values.documentRequired}
                                        onChange={checked => set('documentRequired', checked)}
                                        aria-label="Supporting documents"
                                    />
                                    {values.documentRequired && (
                                        <Input
                                            value={values.documentName}
                                            maxLength={120}
                                            placeholder="What to ask for"
                                            aria-label="What to ask for"
                                            onChange={event =>
                                                set('documentName', event.target.value)
                                            }
                                        />
                                    )}
                                </Flex>
                            </Field>
                        </>
                    )}
                </Flex>

                <ConfirmationModal
                    isOpen={confirmOpen}
                    handleCancel={() => setConfirmOpen(false)}
                    title={`Save changes to ${type?.name ?? 'this leave type'}?`}
                    description={`This changes ${type?.name} for ${type?.appliesToCount ?? 0} employee${type?.appliesToCount === 1 ? '' : 's'} from today. Leave that's already approved stays as it is.`}
                    handleSubmit={save}
                    isLoading={saving}
                    okText="Save"
                />
            </Drawer>
        </ConfigProvider>
    );
};

export default LeaveTypeDrawer;
