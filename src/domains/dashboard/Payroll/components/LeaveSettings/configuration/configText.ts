import dayjs from 'dayjs';

import { LeaveConfig, LeaveConfigResponse, LeaveCycleSettings } from '../../../api/leaveConfig';

// Configuration page wording: the credit date cards, the sandwich example and the month list.
// Same text as the prototype.

export const CREDIT_DATE_OPTIONS = [
    { value: 'START', label: 'Start of the month' },
    { value: 'END', label: 'End of the month' },
    { value: 'CUSTOM', label: 'Custom date' },
];

export const ROUNDING_OPTIONS = [
    { value: 'NONE', label: 'No rounding' },
    { value: 'HALF', label: 'Nearest half day' },
    { value: 'DAY', label: 'Nearest day' },
];

export const LOP_OPTIONS = [
    { value: 'USED_UP', label: 'Only once paid leave is used up' },
    { value: 'ANY_TIME', label: 'Any time, even with paid leave left' },
];

export const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];
// A leave year can't start on 29 February.
export const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const ordinal = (n: number) => {
    const lastTwo = n % 100;
    if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
    return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
};

// "13:30" → "1:30 PM"
export const timeText = (time: string) => dayjs(`2000-01-01T${time}`).format('h:mm A');

// The two cards under Credit date.
export const creditCards = (config: LeaveConfig) => {
    if (config.creditDate === 'END') {
        return {
            monthly: 'On the last day of each month, once the month is worked.',
            daily: 'Once each day is over (the day counts from the next day).',
        };
    }
    if (config.creditDate === 'CUSTOM') {
        return {
            monthly: `On the ${ordinal(config.creditDay)} of each month.`,
            daily: `Each day from ${timeText(config.creditTime)}.`,
        };
    }
    return {
        monthly: 'On the 1st of each month, for the month ahead.',
        daily: 'At the start of each day.',
    };
};

/**
 * The live sandwich example: leave from the 1st to the 9th, with the 6th and 7th weekly offs
 * and the 4th a public holiday — 6 working days, 9 days in total.
 */
export const sandwichExample = (config: LeaveConfig) => {
    const without = 6;
    const { on, when, overDays, weeklyOffs, holidays } = config.sandwich;
    const totalDays = 9;
    const applies = on && (when === 'ALWAYS' || totalDays > overDays);
    const withRule = without + (applies && weeklyOffs ? 2 : 0) + (applies && holidays ? 1 : 0);
    return { with: withRule, without };
};

// "2026-12-31" → "Thu 31 Dec 2026"
export const rollForwardText = (date: string | null) =>
    date ? dayjs(date).format('ddd D MMM YYYY') : null;

// ── Changes that start next leave year ────────────────────────────────────────────
const shortDate = (date: string) => dayjs(date).format('D MMM YYYY');
const startsText = (date: string | null) =>
    date ? `from ${shortDate(date)}` : "from each employee's next leave year";

const creditDateLabel = (s: LeaveCycleSettings) => {
    if (s.creditDate === 'CUSTOM')
        return `custom date (${ordinal(s.creditDay)}, ${timeText(s.creditTime)})`;
    return s.creditDate === 'END' ? 'end of the month' : 'start of the month';
};
const roundingLabel = (s: LeaveCycleSettings) =>
    (
        ROUNDING_OPTIONS.find(option => option.value === s.rounding)?.label ?? 'No rounding'
    ).toLowerCase();
const leaveYearLabel = (s: LeaveCycleSettings) =>
    s.leaveYear.basis === 'JOINING'
        ? "each employee's joining date"
        : `${s.leaveYear.startDay} ${MONTHS[s.leaveYear.startMonth - 1]}`;

const GROUPS = {
    creditDate: {
        same: (a: LeaveCycleSettings, b: LeaveCycleSettings) =>
            a.creditDate === b.creditDate &&
            a.creditDay === b.creditDay &&
            a.creditTime === b.creditTime,
        label: creditDateLabel,
    },
    rounding: {
        same: (a: LeaveCycleSettings, b: LeaveCycleSettings) => a.rounding === b.rounding,
        label: roundingLabel,
    },
    leaveYear: {
        same: (a: LeaveCycleSettings, b: LeaveCycleSettings) =>
            JSON.stringify(a.leaveYear) === JSON.stringify(b.leaveYear),
        label: leaveYearLabel,
    },
};
export type CycleGroup = keyof typeof GROUPS;

/**
 * The note under Credit date / Rounding / Leave year when what's shown isn't in force yet:
 * an unsaved change, or a saved change that starts next leave year.
 * e.g. "Takes effect from 1 Jan 2028. Until then: start of the month."
 */
export const cycleNote = (group: CycleGroup, values: LeaveConfig, data: LeaveConfigResponse) => {
    const { same, label } = GROUPS[group];
    const inForce = data.pending?.current ?? data.config;
    if (same(values, data.config) && !data.pending) return null;
    if (!same(values, data.config)) {
        if (same(values, inForce)) return null;
        return `Takes effect ${startsText(data.nextLeaveYearStart)}. Until then: ${label(inForce)}.`;
    }
    if (same(data.config, inForce)) return null;
    return `Takes effect ${startsText(data.pending?.effectiveFrom ?? null)}. Until then: ${label(inForce)}.`;
};

/** Leave year, credit date or rounding differ from what's saved. */
export const cycleSettingsChanged = (values: LeaveConfig, saved: LeaveConfig) =>
    (Object.keys(GROUPS) as CycleGroup[]).some(group => !GROUPS[group].same(values, saved));

export const nextLeaveYearText = (data: LeaveConfigResponse) => startsText(data.nextLeaveYearStart);
