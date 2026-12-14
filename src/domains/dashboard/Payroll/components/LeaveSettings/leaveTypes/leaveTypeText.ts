import dayjs from 'dayjs';

import {
    CarryForwardExcess,
    CreditMethod,
    EventTrigger,
    LeaveType,
    LeaveTypeInput,
    OnLeaving,
    ProbationCredit,
    YearEndRule,
} from '../../../api/leaveTypes';

// Wording for the Leave Policies page: table cells, the View popup, worked examples and the
// drawer's starting values. The server checks the same rules (payroll utils/leaveTypeRules.js).

export const MATERNITY_MIN = { firstChildDays: 182, secondChildDays: 182, thirdChildDays: 84 };
export const MATERNITY_MAX_WEEKS_BEFORE = 8;
export const MATERNITY_MAX_WEEKS_BEFORE_THIRD = 6;
export const MATERNITY_HEADCOUNT_LIMIT = 10;

// 1, 1.5, 1.17 — at most two decimals, no trailing zeros.
export const formatNumber = (value: number) => String(Math.round(value * 100) / 100);
export const daysText = (value: number) => `${formatNumber(value)} ${value === 1 ? 'day' : 'days'}`;

export const KIND_LABELS = { YEARLY: 'Yearly balance', EVENT: 'Per event' } as const;
export const COUNT_IN_LABELS = { WORKING: 'Working days', CALENDAR: 'Calendar days' } as const;
export const GENDER_LABELS = { ALL: 'All', FEMALE: 'Female', MALE: 'Male' } as const;

export const TRIGGERS: Record<EventTrigger, { label: string; date: string }> = {
    BIRTH_OR_ADOPTION: { label: 'Childbirth or adoption', date: 'Date of birth or adoption' },
    BIRTH: { label: 'Childbirth', date: 'Date of birth' },
    ADOPTION: { label: 'Adoption', date: 'Date of adoption' },
    LOSS: {
        label: 'Miscarriage or medical termination',
        date: 'Date of the miscarriage or termination',
    },
    PROCEDURE: { label: 'Surgery or medical procedure', date: 'Date of the procedure' },
    OTHER: { label: 'Other event', date: 'Date of the event' },
};

// "At the end of the leave cycle" is one choice in the drawer, stored as two fields.
export type YearEndChoice = 'LAPSE' | 'ENCASH' | 'CARRY_LAPSE' | 'CARRY_ENCASH';
export const YEAR_END_OPTIONS: { value: YearEndChoice; label: string }[] = [
    { value: 'LAPSE', label: 'All lapse' },
    { value: 'ENCASH', label: 'All encashed' },
    { value: 'CARRY_LAPSE', label: 'Carry forward, the rest lapses' },
    { value: 'CARRY_ENCASH', label: 'Carry forward, the rest is encashed' },
];
export const yearEndChoiceOf = (
    rule: YearEndRule | null,
    excess: CarryForwardExcess | null
): YearEndChoice => {
    if (rule === 'CARRY_FORWARD') return excess === 'ENCASH' ? 'CARRY_ENCASH' : 'CARRY_LAPSE';
    return rule === 'ENCASH' ? 'ENCASH' : 'LAPSE';
};
export const yearEndFromChoice = (
    choice: YearEndChoice
): { yearEndRule: YearEndRule; carryForwardExcess: CarryForwardExcess } => {
    if (choice === 'CARRY_LAPSE')
        return { yearEndRule: 'CARRY_FORWARD', carryForwardExcess: 'LAPSE' };
    if (choice === 'CARRY_ENCASH')
        return { yearEndRule: 'CARRY_FORWARD', carryForwardExcess: 'ENCASH' };
    return { yearEndRule: choice, carryForwardExcess: 'LAPSE' };
};

export const isMaternity = (type?: Pick<LeaveType, 'statutory'> | null) =>
    type?.statutory === 'MATERNITY';

const eventDaysText = (type: Pick<LeaveType, 'eventDays' | 'eventDaysUnit'>) => {
    const amount = type.eventDays ?? 0;
    if (type.eventDaysUnit === 'WEEKS') return `${amount} ${amount === 1 ? 'week' : 'weeks'}`;
    return daysText(amount);
};

const creditText = (method: CreditMethod | null, daysPerYear: number) => {
    const perMonth = daysPerYear / 12;
    if (method === 'MONTHLY') return `Monthly · ${daysText(perMonth)} a month`;
    if (method === 'DAILY') return `Daily · about ${daysText(perMonth)} a month`;
    return `All at once · ${daysText(daysPerYear)}`;
};

// ── Table ──────────────────────────────────────────────────────────────────────────
export const subtitleOf = (type: LeaveType, maternityRequired: boolean) => {
    if (isMaternity(type)) {
        if (maternityRequired) return 'Statutory · required';
        return type.isActive ? 'Statutory · optional' : 'Statutory · optional, not offered';
    }
    return type.isActive ? KIND_LABELS[type.kind] : `${KIND_LABELS[type.kind]} · Inactive`;
};

export const numberOfDaysText = (type: LeaveType) => {
    if (isMaternity(type)) return `${type.maternity?.firstChildDays ?? 0} days per birth`;
    if (type.kind === 'EVENT') return `${eventDaysText(type)} per event`;
    return `${daysText(type.daysPerYear ?? 0)} a year`;
};

export const accrualText = (type: LeaveType) =>
    type.kind === 'EVENT' ? 'Per event' : creditText(type.creditMethod, type.daysPerYear ?? 0);

export const carryoverText = (type: LeaveType) =>
    type.kind === 'YEARLY' && type.yearEndRule === 'CARRY_FORWARD' && type.carryForwardLimit
        ? `Yes, up to ${daysText(type.carryForwardLimit)}`
        : 'No';

// ── Worked examples (drawer + View) ────────────────────────────────────────────────
const EXAMPLE_EVENT_DATE = dayjs('2026-12-01');
const shortDate = (date: dayjs.Dayjs) => date.format('D MMM');

export const eventDateLabelOf = (input: Pick<LeaveTypeInput, 'eventTrigger' | 'eventDateLabel'>) =>
    input.eventTrigger === 'OTHER'
        ? input.eventDateLabel.trim() || TRIGGERS.OTHER.date
        : TRIGGERS[input.eventTrigger].date;

// "Example: event on 1 Dec → the leave can start from 1 Nov to 1 Mar; …"
export const startWindowExample = (before: number | null, after: number | null, what: string) => {
    const from =
        before === null
            ? 'any time before it'
            : shortDate(EXAMPLE_EVENT_DATE.subtract(before, 'day'));
    const to =
        after === null ? 'any time after it' : shortDate(EXAMPLE_EVENT_DATE.add(after, 'day'));
    return `Example: ${what} on ${shortDate(EXAMPLE_EVENT_DATE)} → the leave can start from ${from} to ${to}; its days then run on from the start date in one go.`;
};

export const maternityWindowText = (weeksBefore: number, weeksAfter: number) =>
    `From ${weeksBefore} weeks before (at most ${MATERNITY_MAX_WEEKS_BEFORE_THIRD} for the third child or later) to ${weeksAfter} weeks after the delivery date`;

// ── View popup: every rule, grouped as in the drawer (same wording as the prototype) ──
export type ViewGroup = { title: string; rows: [string, string][] };

const APPLIES_TEXT = {
    ALL: 'All employees',
    FEMALE: 'Female employees',
    MALE: 'Male employees',
} as const;

const PROBATION_TEXT: Record<ProbationCredit, string> = {
    MONTHLY: 'Credited monthly',
    DAILY: 'Credited daily',
    ALL_AT_ONCE: 'Full entitlement straight away',
    NONE: 'Not available until confirmed',
};

const CREDITED_TEXT: Record<CreditMethod, string> = {
    ALL_AT_ONCE: 'At the start of the leave cycle',
    MONTHLY: 'Monthly',
    DAILY: 'Daily',
};

const accrualOf = (method: CreditMethod | null, daysPerYear: number) => {
    const perMonth = daysPerYear / 12;
    if (method === 'MONTHLY') return `${daysText(perMonth)} a month`;
    if (method === 'DAILY') return `≈ ${formatNumber(perMonth)} a month, accrued daily`;
    return `All ${daysText(daysPerYear)} at once`;
};

const yearEndText = (type: LeaveType) => {
    if (type.yearEndRule === 'CARRY_FORWARD' && type.carryForwardLimit) {
        const rest = type.carryForwardExcess === 'ENCASH' ? 'the rest encashed' : 'the rest lapses';
        return `Carry forward up to ${daysText(type.carryForwardLimit)}, ${rest}`;
    }
    return type.yearEndRule === 'ENCASH' ? 'All encashed' : 'All lapse';
};

const ON_LEAVING_TEXT: Record<OnLeaving, string> = {
    ENCASH: 'Encash in F&F',
    BRING_FORWARD: 'Shorten notice period',
    LAPSE: 'Lapses',
};

// Yearly types: when a document is asked for.
const yearlyDocumentsText = (type: LeaveType) => {
    if (!type.documentRequired || type.documentAfterDays === null) return 'Never';
    return type.documentAfterDays === 0
        ? 'Always'
        : `When longer than ${daysText(type.documentAfterDays)}`;
};

// Per-event types: what is asked for.
const eventDocumentsText = (type: LeaveType) =>
    type.documentRequired ? type.documentName || 'Required' : 'Not needed';

const askedDateOf = (type: LeaveType) => {
    const trigger = type.eventTrigger ?? 'OTHER';
    return trigger === 'OTHER'
        ? type.eventDateLabel || TRIGGERS.OTHER.date
        : TRIGGERS[trigger].date;
};

const windowText = (before: number | null, after: number | null, dateLabel: string) => {
    const what = dateLabel.toLowerCase();
    if (before === null && after === null) return 'Can start any time';
    if (before !== null && after !== null) {
        return after === 0
            ? `Can start up to ${daysText(before)} before the ${what}`
            : `Can start from ${daysText(before)} before to ${daysText(after)} after the ${what}`;
    }
    if (before !== null) return `Can start from ${daysText(before)} before the ${what}`;
    return `Can start up to ${daysText(after ?? 0)} after the ${what}`;
};

export const viewGroupsOf = (
    type: LeaveType,
    maternityRequired: boolean,
    headcount: number
): ViewGroup[] => {
    const maternity = isMaternity(type);
    let status = type.isActive ? 'Active (shown to employees)' : 'Inactive (hidden from employees)';
    if (maternity && maternityRequired)
        status = `Required by law (${headcount} employees), shown to employees`;

    const general: [string, string][] = [
        ['Status', status],
        ['Kind', maternity ? 'Statutory, per event' : KIND_LABELS[type.kind]],
        ['Counted in', COUNT_IN_LABELS[type.countIn]],
        ['Applicable gender', APPLIES_TEXT[type.applicableGender]],
    ];

    if (maternity) {
        const m = type.maternity;
        return [
            { title: 'Leave type', rows: general },
            {
                title: 'Per event',
                rows: [
                    ['Triggered by', 'Expected or actual date of delivery'],
                    [
                        'Days by child',
                        `First child ${m?.firstChildDays ?? 0} · Second child ${m?.secondChildDays ?? 0} · Third child or later ${m?.thirdChildDays ?? 0}`,
                    ],
                    [
                        'When it can start',
                        maternityWindowText(m?.weeksBefore ?? 0, m?.weeksAfter ?? 0),
                    ],
                    ['Supporting documents', eventDocumentsText(type)],
                ],
            },
        ];
    }

    if (type.kind === 'EVENT') {
        const trigger = type.eventTrigger ?? 'OTHER';
        return [
            { title: 'Leave type', rows: general },
            {
                title: 'Per event',
                rows: [
                    ['Triggered by', `${TRIGGERS[trigger].label} (asks for: ${askedDateOf(type)})`],
                    ['Number of days', `${eventDaysText(type)} for one event, taken in one go`],
                    [
                        'When it can start',
                        windowText(
                            type.startWindowBefore,
                            type.startWindowAfter,
                            askedDateOf(type)
                        ),
                    ],
                    ['Supporting documents', eventDocumentsText(type)],
                ],
            },
        ];
    }

    const days = type.daysPerYear ?? 0;
    const credit = type.creditMethod ?? 'ALL_AT_ONCE';
    return [
        {
            title: 'Leave type',
            rows: [
                ...general,
                ['Days per year', `${formatNumber(days)} (${formatNumber(days / 12)} a month)`],
            ],
        },
        {
            title: '1 · During probation',
            rows: [['Rule', PROBATION_TEXT[type.probationCredit ?? 'NONE']]],
        },
        {
            title: '2 · After probation',
            rows: [
                ['Credited', `${CREDITED_TEXT[credit]} · ${accrualOf(credit, days)}`],
                ['End of the leave cycle', yearEndText(type)],
            ],
        },
        {
            title: '3 · When an employee leaves',
            rows: [['Unused leave', ON_LEAVING_TEXT[type.onLeaving ?? 'LAPSE']]],
        },
        {
            title: 'Requests',
            rows: [
                ['Half days', type.halfDayAllowed ? 'Allowed' : 'Not allowed'],
                ['Supporting documents', yearlyDocumentsText(type)],
            ],
        },
    ];
};

// "Used in 11 requests, so it can't be deleted or renamed."
export const usageNoteOf = (type: LeaveType) => {
    const count = type.requestCount;
    const base = `Used in ${count} request${count === 1 ? '' : 's'}`;
    return type.isUsed ? `${base}, so it can't be deleted or renamed.` : `${base}.`;
};

// ── Drawer starting values ─────────────────────────────────────────────────────────
export const NEW_LEAVE_TYPE: LeaveTypeInput = {
    name: '',
    kind: 'YEARLY',
    countIn: 'WORKING',
    applicableGender: 'ALL',
    daysPerYear: 12,
    creditMethod: 'MONTHLY',
    probationCredit: 'MONTHLY',
    yearEndRule: 'LAPSE',
    carryForwardLimit: null,
    carryForwardExcess: 'LAPSE',
    onLeaving: 'LAPSE',
    halfDayAllowed: true,
    documentRequired: false,
    documentAfterDays: null,
    documentName: '',
    eventTrigger: 'OTHER',
    eventDateLabel: '',
    eventDays: null,
    eventDaysUnit: 'DAYS',
    startWindowBefore: null,
    startWindowAfter: null,
    maternity: null,
};

// A saved type as drawer values; fields of the other kind get the new-type defaults, so
// switching kind in the drawer starts from sensible values.
export const inputOf = (type: LeaveType): LeaveTypeInput => ({
    ...NEW_LEAVE_TYPE,
    name: type.name,
    kind: type.kind,
    countIn: type.countIn,
    applicableGender: type.applicableGender,
    daysPerYear: type.daysPerYear ?? NEW_LEAVE_TYPE.daysPerYear,
    creditMethod: type.creditMethod ?? NEW_LEAVE_TYPE.creditMethod,
    probationCredit: type.probationCredit ?? NEW_LEAVE_TYPE.probationCredit,
    yearEndRule: type.yearEndRule ?? NEW_LEAVE_TYPE.yearEndRule,
    carryForwardLimit: type.carryForwardLimit,
    carryForwardExcess: type.carryForwardExcess ?? NEW_LEAVE_TYPE.carryForwardExcess,
    onLeaving: type.onLeaving ?? NEW_LEAVE_TYPE.onLeaving,
    halfDayAllowed: type.kind === 'YEARLY' ? type.halfDayAllowed : NEW_LEAVE_TYPE.halfDayAllowed,
    documentRequired: type.documentRequired,
    documentAfterDays: type.documentAfterDays,
    documentName: type.documentName,
    eventTrigger: type.eventTrigger ?? NEW_LEAVE_TYPE.eventTrigger,
    eventDateLabel: type.eventDateLabel,
    eventDays: type.eventDays,
    eventDaysUnit: type.eventDaysUnit ?? NEW_LEAVE_TYPE.eventDaysUnit,
    startWindowBefore: type.startWindowBefore,
    startWindowAfter: type.startWindowAfter,
    maternity: type.maternity,
});

// Same checks as the server, so HR sees the problem next to the field before saving.
export const validateInput = (
    input: LeaveTypeInput,
    maternity: boolean
): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (maternity) {
        const m = input.maternity;
        if (!m) return errors;
        if (!(m.firstChildDays >= MATERNITY_MIN.firstChildDays)) {
            errors.firstChildDays = `At least ${MATERNITY_MIN.firstChildDays} days (the legal minimum).`;
        }
        if (!(m.secondChildDays >= MATERNITY_MIN.secondChildDays)) {
            errors.secondChildDays = `At least ${MATERNITY_MIN.secondChildDays} days (the legal minimum).`;
        }
        if (!(m.thirdChildDays >= MATERNITY_MIN.thirdChildDays)) {
            errors.thirdChildDays = `At least ${MATERNITY_MIN.thirdChildDays} days (the legal minimum).`;
        }
        if (!(m.weeksBefore >= 0 && m.weeksBefore <= MATERNITY_MAX_WEEKS_BEFORE)) {
            errors.weeksBefore = `Leave can start at most ${MATERNITY_MAX_WEEKS_BEFORE} weeks before the delivery date.`;
        }
        if (!(m.weeksAfter >= 0))
            errors.weeksAfter = "Weeks after the delivery date can't be negative.";
        return errors;
    }
    if (!input.name.trim()) errors.name = 'Give the leave type a name.';
    if (input.kind === 'YEARLY') {
        if (!(input.daysPerYear && input.daysPerYear > 0 && input.daysPerYear <= 366)) {
            errors.daysPerYear = 'Enter the days per year.';
        }
        if (
            input.yearEndRule === 'CARRY_FORWARD' &&
            !(input.carryForwardLimit && input.carryForwardLimit > 0)
        ) {
            errors.carryForwardLimit = 'Enter how many days can be carried forward.';
        }
        if (input.documentRequired && input.documentAfterDays === null) {
            errors.documentAfterDays = 'Enter after how many days (0 = every request).';
        }
    } else if (!(input.eventDays && input.eventDays > 0)) {
        errors.eventDays = 'Enter how much can be taken per event.';
    }
    return errors;
};
