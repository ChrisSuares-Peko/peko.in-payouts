import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Alert, Flex, Form, Modal, Radio, Typography } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { Formik, FormikProps, useFormikContext } from 'formik';
import * as Yup from 'yup';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import LeaveDocumentPicker from './LeaveDocumentPicker';
import { InfoTip } from './LeaveOverviewCards';
import {
    DURATION_OPTIONS,
    HALF_OPTIONS,
    LOP_NOTE,
    MATERNITY_CHILD_OPTIONS,
    TIPS,
    daysText,
    formatDays,
    fullDate,
} from './leaveText';
import {
    ApplyLeaveBody,
    DocumentUpload,
    applyLeaveApi,
    editLeaveApi,
    previewLeaveApi,
    requestChangeApi,
    resubmitChangeApi,
} from '../../api/leaves';
import {
    EventLeaveType,
    LeaveOverview,
    LeavePreview,
    LeaveRequestDetail,
    LeaveVersion,
    MaternityChild,
    YearlyLeaveBalance,
} from '../../types';

const { Text, Link } = Typography;

// ESS → Leave: Apply for leave and Request LOP (loss of pay = unpaid leave), as in the
// prototype — and, from the request drawer, Edit request / Update and resubmit (EDIT) and
// Change leave (CHANGE, for approved leave). As the employee fills the form, the server checks
// it (leave-preview): the days it counts, the balance after it, any reason it would be
// refused, and who approves. Send stays off until that check passes.

export type LeaveRequestMode = 'LEAVE' | 'LOP' | 'EDIT' | 'CHANGE';

type Values = {
    leaveType: string;
    duration: 'FULL' | 'HALF';
    startDate: string;
    endDate: string;
    half: 'FIRST_HALF' | 'SECOND_HALF';
    eventDate: string;
    maternityChild: '' | MaternityChild;
    reason: string;
};

type Props = {
    open: boolean;
    mode: LeaveRequestMode;
    overview: LeaveOverview;
    presetTypeId?: string | null;
    // EDIT / CHANGE: the request or approved leave, from the drawer.
    existing?: LeaveRequestDetail | null;
    // CHANGE: a change request the approver sent back ("Ask for update"), to update and
    // resubmit (prototype). Its `leave` is the approved original, its `change` the version sent.
    changeRequest?: LeaveRequestDetail | null;
    onClose: () => void;
    onSent: () => void;
    onSwitchToLop: () => void;
};

const PREVIEW_DELAY_MS = 350;
const DAY = 'YYYY-MM-DD';
const MODAL_WIDTH = 520;

/** When per-event leave can start: the window around the event date (null = no limit). */
const eventWindow = (type: EventLeaveType, eventDate: string, child: '' | MaternityChild) => {
    if (!eventDate)
        return {
            earliest: null as Dayjs | null,
            latest: null as Dayjs | null,
            entitlement: type.days,
        };
    const event = dayjs(eventDate);
    let before = type.startWindowBefore;
    let after = type.startWindowAfter;
    let entitlement = type.days;
    if (type.isMaternity && type.maternity) {
        const weeksBefore =
            child === 'THIRD_PLUS'
                ? Math.min(6, type.maternity.weeksBefore)
                : type.maternity.weeksBefore;
        before = weeksBefore * 7;
        after = (type.maternity.weeksAfter || 0) * 7;
        if (child === 'FIRST') entitlement = type.maternity.firstChildDays;
        if (child === 'SECOND') entitlement = type.maternity.secondChildDays;
        if (child === 'THIRD_PLUS') entitlement = type.maternity.thirdChildDays;
    }
    return {
        earliest: before === null ? null : event.subtract(before, 'day'),
        latest: after === null ? null : event.add(after, 'day'),
        entitlement,
    };
};

/** The duration line: "3 working days + 2 days off in between", "12 calendar days, …". */
const durationText = (preview: LeavePreview, half: boolean) => {
    if (!preview.days) return null;
    if (preview.countIn === 'CALENDAR')
        return `${daysText(preview.days)}, weekends and public holidays included.`;
    const working = preview.workingDays ?? preview.days;
    if (half)
        return `${daysText(preview.days)}: half of ${working} working ${working === 1 ? 'day' : 'days'}.`;
    const sandwich = preview.sandwichDays
        ? ` + ${preview.sandwichDays} ${preview.sandwichDays === 1 ? 'day' : 'days'} off in between`
        : '';
    return `${working} working ${working === 1 ? 'day' : 'days'}${sandwich}.`;
};

const buildSchema = (
    mode: LeaveRequestMode,
    findEvent: (id: string) => EventLeaveType | undefined
) =>
    Yup.object({
        leaveType: mode !== 'LOP' ? Yup.string().required('Choose a leave type.') : Yup.string(),
        startDate: Yup.string().required('Pick the first day.'),
        endDate: Yup.string()
            .required('Pick the last day.')
            .test(
                'after-start',
                'The last day can’t be before the first day.',
                (value, ctx) =>
                    !value ||
                    !ctx.parent.startDate ||
                    !dayjs(value).isBefore(dayjs(ctx.parent.startDate), 'day')
            ),
        eventDate: Yup.string().test(
            'event-date',
            'Add the date first.',
            (value, ctx) => !findEvent(ctx.parent.leaveType) || !!value
        ),
        maternityChild: Yup.string().test(
            'child',
            'Choose which child this is.',
            (value, ctx) => !findEvent(ctx.parent.leaveType)?.isMaternity || !!value
        ),
        reason: Yup.string()
            .trim()
            .required('Add a short reason.')
            .max(300, 'Keep the reason to 300 characters.'),
    });

/** A label above a control, with an optional ⓘ. */
const FieldLabel = ({ text, tip }: { text: string; tip?: string }) => (
    <Flex align="center" gap={6}>
        <Text className="text-sm">{text}</Text>
        {tip && <InfoTip title={tip} label={`About ${text.toLowerCase()}`} />}
    </Flex>
);

/** Button-style choice (antd Radio buttons) bound to a form field. */
const ChoiceButtons = ({
    name,
    label,
    tip,
    options,
}: {
    name: keyof Values;
    label: string;
    tip?: string;
    options: { label: string; value: string }[];
}) => {
    const { values, setFieldValue, errors, touched } = useFormikContext<Values>();
    const error = touched[name] ? errors[name] : undefined;
    return (
        <Flex vertical gap={4}>
            <FieldLabel text={label} tip={tip} />
            <Radio.Group
                optionType="button"
                value={values[name] || undefined}
                options={options}
                aria-label={label}
                onChange={event => setFieldValue(name, event.target.value)}
            />
            {error && (
                <Text type="danger" className="text-xs">
                    {String(error)}
                </Text>
            )}
        </Flex>
    );
};

/** Asks the server about the form as it changes (debounced; older answers are dropped). */
const PreviewWatcher = ({
    mode,
    ignoreLeaveId,
    onPreview,
}: {
    mode: LeaveRequestMode;
    ignoreLeaveId?: string;
    onPreview: (p: LeavePreview | null, loading: boolean) => void;
}) => {
    const { values } = useFormikContext<Values>();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const latest = useRef(0);
    const { leaveType, duration, startDate, endDate, half, eventDate, maternityChild } = values;

    useEffect(() => {
        const ready =
            (mode === 'LOP' || leaveType) &&
            startDate &&
            endDate &&
            !dayjs(endDate).isBefore(dayjs(startDate), 'day');
        if (!ready) {
            onPreview(null, false);
            return undefined;
        }
        const request = latest.current + 1;
        latest.current = request;
        onPreview(null, true);
        const timer = setTimeout(async () => {
            try {
                const result = await previewLeaveApi(
                    { userType: role, userId: id },
                    {
                        start: startDate,
                        end: endDate,
                        typeOfLeave: mode !== 'LOP' ? leaveType : undefined,
                        isUnpaidLeave: mode === 'LOP',
                        halfDaySelection: duration === 'HALF' ? half : undefined,
                        eventDate: eventDate || undefined,
                        maternityChild: maternityChild || undefined,
                        ignoreLeaveId,
                    }
                );
                if (latest.current === request) onPreview(result, false);
            } catch {
                if (latest.current === request) onPreview(null, false);
            }
        }, PREVIEW_DELAY_MS);
        return () => clearTimeout(timer);
    }, [
        mode,
        leaveType,
        duration,
        startDate,
        endDate,
        half,
        eventDate,
        maternityChild,
        ignoreLeaveId,
        role,
        id,
        onPreview,
    ]);

    return null;
};

// The fields that make a change (the server refuses a change request where none of them moved).
const CHANGE_FIELDS: (keyof Values)[] = [
    'leaveType',
    'duration',
    'startDate',
    'endDate',
    'half',
    'eventDate',
    'maternityChild',
];

/** Change leave: tells the modal whether the form still matches the approved leave. */
const ChangeWatcher = ({
    baseline,
    onChange,
}: {
    baseline: Values;
    onChange: (unchanged: boolean) => void;
}) => {
    const { values } = useFormikContext<Values>();
    // Half (first / second) only matters for half days.
    const unchanged = CHANGE_FIELDS.every(
        field =>
            (field === 'half' && values.duration !== 'HALF') || values[field] === baseline[field]
    );
    useEffect(() => onChange(unchanged), [unchanged, onChange]);
    return null;
};

const day = (value: string | null | undefined) => (value ? String(value).slice(0, 10) : '');

const LeaveRequestModal = ({
    open,
    mode,
    overview,
    presetTypeId = null,
    existing: given = null,
    changeRequest = null,
    onClose,
    onSent,
    onSwitchToLop,
}: Props) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const formRef = useRef<FormikProps<Values> | null>(null);
    const [preview, setPreview] = useState<LeavePreview | null>(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [sending, setSending] = useState(false);
    // Change leave: Send stays off until the type, dates or half days differ from the leave.
    const [unchanged, setUnchanged] = useState(true);
    // Supporting document: asked for only when the type's rule needs it (prototype).
    const [doc, setDoc] = useState<DocumentUpload | null>(null);

    // Comp off is offered like a yearly type (its balance comes from approved comp off).
    const compOff = overview.compOff?.show && overview.compOff.typeId ? overview.compOff : null;
    const yearlyById = useMemo(() => {
        const map = new Map(overview.yearly.map(t => [t.id, t]));
        if (compOff?.typeId) {
            map.set(compOff.typeId, {
                ...(overview.yearly[0] || {}),
                id: compOff.typeId,
                name: 'Comp off',
                kind: 'YEARLY',
                halfDayAllowed: true,
                notAvailable: false,
                available: compOff.available,
                total: compOff.earned,
                waiting: compOff.waiting,
            } as YearlyLeaveBalance);
        }
        return map;
    }, [overview.yearly, compOff]);
    const eventById = useMemo(
        () => new Map(overview.events.map(t => [t.id, t])),
        [overview.events]
    );
    const schema = useMemo(
        () => buildSchema(mode, typeId => eventById.get(typeId)),
        [mode, eventById]
    );

    // A type not available during probation stays listed with a note; choosing it shows the
    // server's refusal and Send stays off.
    const typeOptions = useMemo(
        () => [
            ...overview.yearly.map(t => ({
                value: t.id,
                label: t.notAvailable ? `${t.name} · not available during probation` : t.name,
            })),
            ...overview.events.map(t => ({ value: t.id, label: t.name })),
            ...(compOff?.typeId ? [{ value: compOff.typeId, label: 'Comp off' }] : []),
        ],
        [overview.yearly, overview.events, compOff]
    );

    const onPreview = useCallback((next: LeavePreview | null, loading: boolean) => {
        setPreview(next);
        setPreviewLoading(loading);
    }, []);

    const joinDate = overview.employee.dateOfJoin ? dayjs(overview.employee.dateOfJoin) : undefined;
    const lastDay = overview.employee.lastWorkingDay
        ? dayjs(overview.employee.lastWorkingDay)
        : undefined;
    // EDIT / CHANGE are for leave with a type; loss of pay is only withdrawn or cancelled.
    const typed = mode !== 'LOP';
    const isEdit = mode === 'EDIT';
    const isChange = mode === 'CHANGE';
    // A sent-back change: the original leave is `changeRequest.leave`; the form starts from the
    // version that was sent (`changeRequest.change`) and its reason.
    const sentBack = isChange && changeRequest ? changeRequest : null;
    const existing: LeaveRequestDetail | null = sentBack
        ? {
              ...sentBack,
              ...sentBack.leave,
              id: sentBack.leave?.id || '',
              document: sentBack.change?.document || null,
          }
        : given;
    const version = sentBack ? sentBack.change || null : existing;
    let updateRequest = isEdit ? existing?.updateRequest || null : null;
    if (sentBack) updateRequest = sentBack.updateRequest || null;
    const lopBlocked =
        mode === 'LOP' && overview.lossOfPay.rule === 'USED_UP'
            ? overview.lossOfPay.blockedMessage
            : null;
    const existingDoc = (isEdit || isChange) && existing?.document ? existing.document : null;
    const docNeeded = !!preview?.document?.required;
    const docMissing = docNeeded && !doc && !existingDoc;
    const sendDisabled =
        !!lopBlocked || previewLoading || !preview?.ok || docMissing || (isChange && unchanged);

    let title = 'Apply for leave';
    let okText = 'Send request';
    if (mode === 'LOP') title = 'Request loss of pay';
    if (isEdit) {
        title = updateRequest
            ? `Update your ${(existing?.typeOfLeave?.name || 'leave').toLowerCase()} request`
            : 'Edit your leave request';
        okText = updateRequest ? 'Resubmit' : 'Send request';
    }
    if (isChange) {
        title = sentBack ? 'Update your leave change' : 'Change leave';
        okText = sentBack ? 'Resubmit' : 'Send for approval';
    }

    type Source = Partial<
        Pick<
            LeaveVersion,
            'typeOfLeave' | 'halfDaySelection' | 'eventDate' | 'maternityChild' | 'start' | 'end'
        >
    >;
    const valuesOf = (source: Source | null | undefined, reason: string): Values => ({
        leaveType:
            (source && source.typeOfLeave?.id !== 'UNPAID' ? source.typeOfLeave?.id : '') ||
            (mode === 'LEAVE' && presetTypeId ? presetTypeId : ''),
        duration: source?.halfDaySelection ? 'HALF' : 'FULL',
        startDate: source ? day(source.start) : '',
        endDate: source ? day(source.end) : '',
        half: source?.halfDaySelection || 'FIRST_HALF',
        eventDate: source ? day(source.eventDate) : '',
        maternityChild: source?.maternityChild || '',
        reason,
    });
    const fromExisting = isEdit || isChange ? version : null;
    let startReason = isEdit && existing ? existing.reason || '' : '';
    if (sentBack) startReason = sentBack.reason || '';
    const initialValues = valuesOf(fromExisting, startReason);
    // "Nothing changed" compares with the approved leave (a sent-back change can be resent as is).
    const changeBaseline = sentBack ? valuesOf(existing, startReason) : initialValues;

    const submit = async (values: Values) => {
        if (!preview?.ok) return;
        const event = typed ? eventById.get(values.leaveType) : undefined;
        const body: ApplyLeaveBody = {
            start: values.startDate,
            end: values.endDate,
            leaveCount: preview.days,
            typeOfLeave: typed ? values.leaveType : undefined,
            isUnpaidLeave: !typed,
            halfDaySelection: values.duration === 'HALF' ? values.half : undefined,
            eventDate: event ? values.eventDate : undefined,
            maternityChild:
                event?.isMaternity && values.maternityChild ? values.maternityChild : undefined,
            notes: values.reason.trim(),
            supportingDoc: doc || undefined,
        };
        const scope = { userType: role, userId: id };
        setSending(true);
        try {
            let sent = mode === 'LOP' ? 'Loss of pay request sent' : 'Leave request sent';
            if (isEdit && existing) {
                await editLeaveApi(scope, existing.id, body);
                const first = preview.approvers[0]?.name;
                sent = updateRequest
                    ? `Resubmitted.${first ? ` ${first} has it again.` : ''}`
                    : 'Request updated and sent for approval again';
            } else if (isChange && existing) {
                const change = {
                    start: body.start,
                    end: body.end,
                    typeOfLeave: body.typeOfLeave,
                    isUnpaidLeave: body.isUnpaidLeave,
                    halfDaySelection: body.halfDaySelection,
                    eventDate: body.eventDate,
                    maternityChild: body.maternityChild,
                    supportingDoc: body.supportingDoc,
                    reason: body.notes || '',
                };
                if (sentBack) {
                    await resubmitChangeApi(scope, sentBack.id, change);
                    const first = preview.approvers[0]?.name;
                    sent = `Resubmitted.${first ? ` ${first} has it again.` : ''} Your leave stays as it is until it’s approved.`;
                } else {
                    await requestChangeApi(scope, existing.id, change);
                    sent =
                        'Change sent for approval. Your leave stays as it is until it’s approved.';
                }
            } else {
                await applyLeaveApi(scope, body);
            }
            dispatch(showToast({ description: sent, variant: 'success' }));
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
            open={open}
            onCancel={onClose}
            onOk={() => formRef.current?.submitForm()}
            title={title}
            okText={okText}
            cancelText="Cancel"
            okButtonProps={{ loading: sending, disabled: sendDisabled }}
            width={MODAL_WIDTH}
            destroyOnClose
            maskClosable={false}
        >
            <Formik
                innerRef={formRef}
                initialValues={initialValues}
                validationSchema={schema}
                onSubmit={submit}
            >
                {({ values, setFieldValue }) => {
                    const yearly: YearlyLeaveBalance | undefined = typed
                        ? yearlyById.get(values.leaveType)
                        : undefined;
                    const event = typed ? eventById.get(values.leaveType) : undefined;
                    const halfAllowed = !typed || !!yearly?.halfDayAllowed;
                    // The balance as the server counts it for this request (an edit or change
                    // gets its own days back), or today's from the overview before dates are set.
                    const available = preview?.available ?? yearly?.available ?? 0;
                    const total = preview?.total ?? yearly?.total ?? 0;
                    const waiting = preview?.waiting ?? yearly?.waiting ?? 0;
                    const window = event
                        ? eventWindow(event, values.eventDate, values.maternityChild)
                        : null;
                    const minStart =
                        window?.earliest && (!joinDate || window.earliest.isAfter(joinDate))
                            ? window.earliest
                            : joinDate;
                    const maxStart =
                        window?.latest && (!lastDay || window.latest.isBefore(lastDay))
                            ? window.latest
                            : lastDay;
                    const maxEnd =
                        event && event.countIn === 'CALENDAR' && values.startDate && window
                            ? dayjs(values.startDate).add(window.entitlement - 1, 'day')
                            : lastDay;
                    const line = preview ? durationText(preview, values.duration === 'HALF') : null;
                    let windowHint: string | null = null;
                    if (window?.earliest && window.latest) {
                        windowHint = `Can start between ${fullDate(window.earliest.format(DAY))} and ${fullDate(window.latest.format(DAY))}. Taken in one go.`;
                    } else if (window?.earliest) {
                        windowHint = `Can start from ${fullDate(window.earliest.format(DAY))}. Taken in one go.`;
                    } else if (window?.latest) {
                        windowHint = `Has to start by ${fullDate(window.latest.format(DAY))}. Taken in one go.`;
                    }

                    const onTypeChange = (typeId: string) => {
                        if (!yearlyById.get(typeId)?.halfDayAllowed)
                            setFieldValue('duration', 'FULL');
                        if (!eventById.get(typeId)) {
                            setFieldValue('eventDate', '');
                            setFieldValue('maternityChild', '');
                        }
                    };
                    const onStartChange = (start: string | string[]) => {
                        const value = Array.isArray(start) ? start[0] : start;
                        if (!value) return;
                        if (event && event.countIn === 'CALENDAR' && window) {
                            // Per-event leave fills in the whole entitlement; it can be shortened.
                            setFieldValue(
                                'endDate',
                                dayjs(value)
                                    .add(window.entitlement - 1, 'day')
                                    .format(DAY)
                            );
                        } else if (
                            !values.endDate ||
                            dayjs(values.endDate).isBefore(dayjs(value), 'day')
                        ) {
                            setFieldValue('endDate', value);
                        }
                    };

                    return (
                        <Form layout="vertical" component="div">
                            <PreviewWatcher
                                mode={mode}
                                ignoreLeaveId={existing?.id}
                                onPreview={onPreview}
                            />
                            {isChange && (
                                <ChangeWatcher baseline={changeBaseline} onChange={setUnchanged} />
                            )}
                            <Flex vertical gap={12} className="pt-1 [&_.ant-form-item]:!mb-0">
                                {updateRequest && (
                                    <Alert
                                        type="warning"
                                        showIcon
                                        message={`${updateRequest.by} asked for an update`}
                                        description={updateRequest.comment || undefined}
                                    />
                                )}
                                {isEdit && (
                                    <Text type="secondary" className="text-xs">
                                        Saving your changes sends the request back to the start of
                                        the approval chain.
                                    </Text>
                                )}
                                {isChange && existing && (
                                    <div className="rounded-lg bg-bgGray px-3 py-2">
                                        <Text className="block text-xs text-titleText">
                                            Was (approved)
                                        </Text>
                                        <Text className="text-sm text-valueText">
                                            {existing.typeOfLeave?.name},{' '}
                                            {fullDate(day(existing.start))}
                                            {day(existing.end) !== day(existing.start)
                                                ? ` – ${fullDate(day(existing.end))}`
                                                : ''}{' '}
                                            · {daysText(existing.days)}
                                        </Text>
                                    </div>
                                )}
                                {isChange && (
                                    <Text type="secondary" className="text-xs">
                                        Your approved leave stays as it is until the change is
                                        approved.
                                    </Text>
                                )}
                                {mode === 'LOP' && (
                                    <Alert
                                        type="warning"
                                        message={
                                            <Flex align="center" gap={6}>
                                                <Text className="text-sm">
                                                    <span className="font-medium">
                                                        Unpaid leave
                                                    </span>{' '}
                                                    · these days are deducted from your salary
                                                </Text>
                                                <InfoTip
                                                    title={TIPS.lop}
                                                    label="About loss of pay"
                                                />
                                            </Flex>
                                        }
                                    />
                                )}
                                {lopBlocked && (
                                    <Alert
                                        type="error"
                                        message={lopBlocked}
                                        description="Loss of pay is only once all your paid leave is used up. Apply for leave instead."
                                    />
                                )}

                                {typed && (
                                    <SelectInput
                                        name="leaveType"
                                        label="Leave type"
                                        placeholder="Choose a leave type"
                                        options={typeOptions}
                                        handleChange={onTypeChange}
                                    />
                                )}

                                {yearly && (
                                    <div className="rounded-lg bg-bgGray px-3 py-2">
                                        <Flex align="center" gap={6}>
                                            <Text className="text-sm text-valueText">
                                                <span className="font-medium">
                                                    {formatDays(available)}{' '}
                                                    {available === 1 ? 'day' : 'days'} available
                                                </span>{' '}
                                                {values.leaveType === compOff?.typeId
                                                    ? 'of comp off'
                                                    : `of ${formatDays(total)} this year`}
                                            </Text>
                                            {overview.negativeBalance.on && (
                                                <InfoTip
                                                    title={TIPS.negative(
                                                        overview.negativeBalance.maxDays
                                                    )}
                                                    label="About negative balance"
                                                />
                                            )}
                                        </Flex>
                                        {waiting > 0 && (
                                            <Text className="block text-xs text-titleText">
                                                {formatDays(waiting)}{' '}
                                                {waiting === 1
                                                    ? 'day waiting for approval is'
                                                    : 'days waiting for approval are'}{' '}
                                                already taken off
                                            </Text>
                                        )}
                                    </div>
                                )}
                                {event && (
                                    <div className="rounded-lg bg-bgGray px-3 py-2">
                                        <Flex align="center" gap={6}>
                                            <Text className="text-sm font-medium text-valueText">
                                                {event.isMaternity && !values.maternityChild
                                                    ? 'Days depend on the child'
                                                    : `${daysText(window?.entitlement ?? event.days)} for this event`}
                                            </Text>
                                            <InfoTip
                                                title={TIPS.eventCard}
                                                label={`About ${event.name}`}
                                            />
                                        </Flex>
                                    </div>
                                )}

                                {halfAllowed && (
                                    <ChoiceButtons
                                        name="duration"
                                        label="Duration"
                                        options={DURATION_OPTIONS}
                                    />
                                )}

                                {event?.isMaternity && (
                                    <ChoiceButtons
                                        name="maternityChild"
                                        label="Which child is this?"
                                        tip={TIPS.maternityChild}
                                        options={MATERNITY_CHILD_OPTIONS}
                                    />
                                )}
                                {event && (
                                    <DatePickerInput
                                        name="eventDate"
                                        label={event.eventDateLabel}
                                        placeholder="Pick the date"
                                        classes="w-full"
                                    />
                                )}

                                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                                    <DatePickerInput
                                        name="startDate"
                                        label="From"
                                        placeholder={
                                            event && !values.eventDate
                                                ? `Add the ${event.eventDateLabel.toLowerCase()} first`
                                                : 'Pick a date'
                                        }
                                        isDisabled={!!event && !values.eventDate}
                                        classes="w-full"
                                        minDate={minStart}
                                        maxDate={maxStart}
                                        handleChange={onStartChange}
                                    />
                                    <DatePickerInput
                                        name="endDate"
                                        label="To"
                                        placeholder="Pick a date"
                                        isDisabled={!!event && !values.startDate}
                                        classes="w-full"
                                        minDate={
                                            values.startDate ? dayjs(values.startDate) : minStart
                                        }
                                        maxDate={maxEnd}
                                    />
                                </div>
                                {windowHint && (
                                    <Text className="-mt-1 text-xs text-titleText">
                                        {windowHint}
                                    </Text>
                                )}

                                {values.duration === 'HALF' && halfAllowed && (
                                    <ChoiceButtons
                                        name="half"
                                        label="Which half of each day"
                                        options={HALF_OPTIONS}
                                    />
                                )}

                                {isChange && unchanged && (
                                    <Text className="text-xs text-titleText">
                                        Change the leave type, dates or half days to send a change.
                                    </Text>
                                )}

                                {(line || preview?.message || previewLoading) && (
                                    <Flex vertical gap={2}>
                                        {line && (
                                            <Text className="text-sm text-valueText">
                                                {line}
                                                {preview?.ok && preview.after !== null && (
                                                    <span className="text-titleText">
                                                        {' '}
                                                        {formatDays(preview.after)} left after this
                                                        {preview.negative
                                                            ? ' (below zero, recovered from your next credits)'
                                                            : ''}
                                                        .
                                                    </span>
                                                )}
                                            </Text>
                                        )}
                                        {preview?.message && !lopBlocked && (
                                            <Text type="danger" className="text-sm">
                                                {preview.message}
                                            </Text>
                                        )}
                                        {previewLoading && (
                                            <Text className="text-xs text-titleText">
                                                Checking…
                                            </Text>
                                        )}
                                    </Flex>
                                )}

                                {(docNeeded || doc) && (
                                    <Flex vertical gap={6}>
                                        <Text className="text-sm text-valueText">
                                            Supporting document{' '}
                                            <span className="text-brandPrimary">*</span>
                                        </Text>
                                        <LeaveDocumentPicker
                                            value={doc}
                                            onChange={setDoc}
                                            existing={existingDoc}
                                            hint={preview?.document?.name || null}
                                            onError={message =>
                                                dispatch(
                                                    showToast({
                                                        description: message,
                                                        variant: 'error',
                                                    })
                                                )
                                            }
                                        />
                                        {docMissing && preview?.document && (
                                            <Text type="warning" className="text-xs">
                                                {preview.document.message}
                                            </Text>
                                        )}
                                    </Flex>
                                )}

                                <TextAreaInput
                                    name="reason"
                                    label={isChange ? 'Reason for the change' : 'Reason'}
                                    placeholder="A short reason for your approver"
                                    maxLength={300}
                                />
                                {isChange && (
                                    <Flex align="center" gap={6}>
                                        <Text type="secondary" className="text-xs">
                                            Past days can only be taken off your leave if you worked
                                            them.
                                        </Text>
                                        <InfoTip
                                            title="Past days can only be taken off your leave if you worked them (checked in on each day)."
                                            label="About changing past days"
                                        />
                                    </Flex>
                                )}

                                {!!preview?.approvers?.length && (
                                    <Flex align="center" gap={6}>
                                        <Text type="secondary" className="text-xs">
                                            Approval:{' '}
                                            {preview.approvers.map(a => a.name).join(' → ')}
                                        </Text>
                                        <InfoTip title={TIPS.approval} label="About approval" />
                                    </Flex>
                                )}
                                {mode === 'LEAVE' && (
                                    <Text type="secondary" className="text-xs">
                                        {LOP_NOTE}{' '}
                                        <Link className="text-xs" onClick={onSwitchToLop}>
                                            Use Request LOP
                                        </Link>
                                    </Text>
                                )}
                            </Flex>
                        </Form>
                    );
                }}
            </Formik>
        </Modal>
    );
};

export default LeaveRequestModal;
