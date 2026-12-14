import dayjs from 'dayjs';

import { LeaveActivityStatus, LeaveOverview, LeaveTypeDetails } from '../../types';

// ESS → Leave: wording, tooltips and small formatters in one place. Explanations are tooltips
// (an ⓘ next to the title); only values, choices, statuses and errors are always on screen.

/** 2.5 → "2.5", 3 → "3", 0.333 → "0.33". */
export const formatDays = (value: number | null | undefined) => {
    if (value === null || value === undefined || Number.isNaN(value)) return '0';
    return String(Math.round(value * 100) / 100);
};

export const daysText = (value: number | null | undefined) =>
    `${formatDays(value)} ${Number(value) === 1 ? 'day' : 'days'}`;

export const shortDate = (date: string | null | undefined) =>
    date ? dayjs(date).format('D MMM') : '';
export const fullDate = (date: string | null | undefined) =>
    date ? dayjs(date).format('D MMM YYYY') : '';
export const dayDate = (date: string | null | undefined) =>
    date ? dayjs(date).format('ddd D MMM') : '';

export const periodText = (start: string, end: string) =>
    start === end ? shortDate(start) : `${shortDate(start)} – ${shortDate(end)}`;

// Status pills: antd's preset colours, so they follow the theme on every brand. A request
// waiting for approval says who has it ("With Arjun Mehta").
export const STATUS_META: Record<LeaveActivityStatus, { label: string; color: string }> = {
    PENDING: { label: 'Pending', color: 'processing' },
    UPDATE_REQUESTED: { label: 'Update requested', color: 'warning' },
    APPROVED: { label: 'Approved', color: 'success' },
    REJECTED: { label: 'Rejected', color: 'error' },
    WITHDRAWN: { label: 'Withdrawn', color: 'default' },
    CANCELLED: { label: 'Cancelled', color: 'default' },
    DISPUTE_PENDING: { label: 'Dispute pending', color: 'processing' },
    DEDUCTED: { label: 'Deducted', color: 'warning' },
    CREDITED: { label: 'Credited', color: 'success' },
    LAPSED: { label: 'Lapsed', color: 'default' },
    ENCASHED: { label: 'Encashed', color: 'default' },
    ADJUSTED: { label: 'Adjusted', color: 'processing' },
    REVERSED: { label: 'Reversed', color: 'default' },
    EXPIRED: { label: 'Expired', color: 'default' },
};

export const statusLabel = (status: LeaveActivityStatus, waitingFor?: string | null) =>
    status === 'PENDING' && waitingFor
        ? `With ${waitingFor}`
        : STATUS_META[status]?.label || status;

/** "Leave year 1 Apr 2026 – 31 Mar 2027 · company leave cycle" */
export const leaveYearText = (year: LeaveOverview['leaveYear']) =>
    `Leave year ${fullDate(year.start)} – ${fullDate(year.end)} · ${year.basis === 'JOINING' ? 'from your joining date' : 'company leave cycle'}`;

export const TIPS = {
    page: 'Your leave balances, what’s coming up and every change to your leave.',
    yearlyCard:
        'Available = credited so far − approved leave − late check-in deductions − leave waiting for approval. Total = this leave year’s entitlement plus anything carried forward.',
    eventCard:
        'No yearly balance: apply when the event happens. One request per event, taken in one go.',
    upcoming: 'Your next leave that hasn’t ended yet, whatever its status.',
    holiday: 'Office-wide days off: you don’t need to apply for these.',
    activity:
        'The last 10 changes to your leave, newest first: requests, credits, carry forward and late or absent days taken from your leave.',
    lop: 'Loss of pay is unpaid leave: the days are deducted from your salary. It goes to the same approvers as leave.',
    approval: 'Once approved, your attendance and timesheet update automatically.',
    negative: (maxDays: number | null) =>
        `You can take ${maxDays === null ? 'any number of days' : `up to ${formatDays(maxDays)} days`} more than you have. The balance goes below zero and is recovered from your next credits.`,
    maternityChild:
        'The days and how early the leave can start depend on it (the third child or later: 84 days, from 6 weeks before). Your approver checks it.',
    probation:
        'Some leave types are not available until you’re confirmed. Your other leave works as usual.',
    leaving: 'Unused leave is settled on your last working day, by each leave type’s rule.',
};

export const BANNERS = {
    probation: 'You’re on probation.',
    leaving: (date: string) => `Your last working day is ${fullDate(date)}.`,
};

export const LOP_NOTE = 'Need unpaid leave (loss of pay)?';

export const MATERNITY_CHILD_OPTIONS = [
    { label: 'First child', value: 'FIRST' },
    { label: 'Second child', value: 'SECOND' },
    { label: 'Third or later', value: 'THIRD_PLUS' },
];

export const DURATION_OPTIONS = [
    { label: 'Full days', value: 'FULL' },
    { label: 'Half days', value: 'HALF' },
];

export const HALF_OPTIONS = [
    { label: 'First half', value: 'FIRST_HALF' },
    { label: 'Second half', value: 'SECOND_HALF' },
];

/** "Up to 26 weeks per event · Calendar days" for a per-event type card. */
export const eventTypeSummary = (type: LeaveOverview['events'][number]) => {
    const amount =
        type.eventDaysUnit === 'WEEKS' && type.eventDays
            ? `${type.eventDays} weeks`
            : daysText(type.days);
    const counting = type.countIn === 'CALENDAR' ? 'Calendar days' : 'Working days';
    return { amount: `Up to ${amount} per event`, counting };
};

// ---------------------------------------------------------------------------------------
// My requests and the request drawer

/** "First half of each day" for a range, "First half" for one day, "Full days" otherwise. */
export const dayTypeText = (
    half: 'FIRST_HALF' | 'SECOND_HALF' | null | undefined,
    isRange: boolean
) => {
    if (!half) return isRange ? 'Full days' : 'Full day';
    const which = half === 'FIRST_HALF' ? 'First half' : 'Second half';
    return isRange ? `${which} of each day` : which;
};

/** The table's Duration cell: "2 days", "0.5 day (first half)". */
export const durationCellText = (
    days: number,
    half: 'FIRST_HALF' | 'SECOND_HALF' | null,
    isRange: boolean
) => {
    if (!half) return daysText(days);
    return `${daysText(days)} (${dayTypeText(half, isRange).toLowerCase()})`;
};

// Times in History are shown in Indian time, whatever the browser's time zone:
// "26 Nov 2026, 10:15 AM".
const IST_DATE = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
});
const IST_TIME = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
});
export const istDate = (at: string | null | undefined) => (at ? IST_DATE.format(new Date(at)) : '');
export const istDateTime = (at: string | null | undefined) =>
    at ? `${IST_DATE.format(new Date(at))}, ${IST_TIME.format(new Date(at))}` : '';

/**
 * A History line, as in the prototype: the employee's own actions without a name ("Leave
 * request sent"), approvers' with theirs ("Leave request approved by Arjun Mehta").
 */
export const historyText = (
    entry: { action: string; by: string | null; level: string | null; comment: string | null },
    noun: string
) => {
    const by = entry.by ? ` by ${entry.by}` : '';
    const lower = noun.toLowerCase();
    switch (entry.action) {
        case 'APPLIED':
        case 'CANCEL_REQUESTED':
        case 'CHANGE_REQUESTED':
            return `${noun} sent`;
        case 'EDITED':
            return `${noun} edited and sent again`;
        case 'RESUBMITTED':
            return `${noun} updated and resubmitted`;
        case 'APPROVED':
            return `${noun} approved${by}`;
        case 'REJECTED':
            return `${noun} rejected${by}`;
        case 'UPDATE_REQUESTED':
            return `${entry.by || 'Your approver'} asked for an update on this ${lower}`;
        case 'WITHDRAWN':
            return `${noun} withdrawn`;
        case 'STEP_SKIPPED':
            return entry.comment || 'A step was skipped';
        case 'CANCELLED':
            return noun === 'Comp off request' ? `Comp off cancelled${by}` : `Leave cancelled${by}`;
        case 'SHORTENED':
            return `Leave shortened by a cancellation${by}`;
        case 'CHANGED':
            return `Leave changed${by}`;
        case 'LOSS_OF_PAY_SPLIT':
            return entry.comment || 'Part of the leave became loss of pay';
        case 'APPROVAL_UNDONE':
            return 'Sent back for a new decision';
        default:
            return entry.action;
    }
};

export const MY_REQUEST_FILTERS: {
    value: 'all' | 'progress' | 'approved' | 'closed';
    label: string;
}[] = [
    { value: 'all', label: 'All' },
    { value: 'progress', label: 'In progress' },
    { value: 'approved', label: 'Approved' },
    { value: 'closed', label: 'Rejected or withdrawn' },
];

// ---------------------------------------------------------------------------------------
// Leave type details

/**
 * The summary line under the cards, e.g. "20 of 30 credited so far · credited monthly · next
 * +2.5 on 1 Jan · up to 5 days carry forward on 31 Dec, the rest lapses · −1 for late or absent days".
 */
export const typeSummaryText = (details: LeaveTypeDetails) => {
    const { summary, cards } = details;
    const parts: string[] = [];
    if (details.type.kind === 'COMP_OFF') {
        const rule = summary.compOff;
        parts.push('Earned by working on weekly offs and public holidays');
        if (rule?.expiryDays)
            parts.push(`each day expires ${rule.expiryDays} days after the day worked`);
        if (rule?.nextExpiry)
            parts.push(
                `next expiry: ${daysText(rule.nextExpiry.days)} on ${shortDate(rule.nextExpiry.date)}`
            );
        if (rule && !rule.on) parts.push('new comp off requests are turned off');
        return parts.join(' · ');
    }
    const soFar = summary.credited + summary.opening + cards.carriedForward;
    parts.push(`${formatDays(soFar)} of ${formatDays(cards.total)} credited so far`);

    const fromOpening = summary.opening > 0 && summary.entitlement === 0;
    const METHOD = {
        ALL_AT_ONCE: 'credited all at once',
        MONTHLY: 'credited monthly',
        DAILY: 'accrues daily',
    };
    if (fromOpening)
        parts.push('opening balance this leave year; the new credit rules start next leave year');
    else parts.push(METHOD[summary.creditMethod]);
    if (summary.nextCredit && summary.nextCredit.method !== 'DAILY') {
        parts.push(
            `next +${formatDays(summary.nextCredit.days)} on ${shortDate(summary.nextCredit.date)}`
        );
    }

    if (summary.onProbation) {
        if (summary.probationCredit === 'NONE') parts.push('not credited until you’re confirmed');
        else if (summary.probationCredit)
            parts.push(`${METHOD[summary.probationCredit]} during probation`);
    }

    const { yearEnd } = summary;
    const on = shortDate(yearEnd.on);
    const excess = yearEnd.excess === 'ENCASH' ? 'the rest is encashed' : 'the rest lapses';
    if (yearEnd.rule === 'ENCASH') parts.push(`unused days are encashed on ${on}`);
    else if (yearEnd.rule === 'CARRY_FORWARD' && yearEnd.carryForwardLimit) {
        parts.push(
            `up to ${daysText(yearEnd.carryForwardLimit)} carry forward on ${on}, ${excess}`
        );
    } else parts.push(`unused days lapse on ${on}`);

    if (summary.attendanceDays > 0)
        parts.push(`−${formatDays(summary.attendanceDays)} for late or absent days`);
    return parts.join(' · ');
};

export const LOG_SHOW_OPTIONS: {
    value: 'ALL' | 'LEAVE' | 'CREDIT' | 'DEDUCTION';
    label: string;
}[] = [
    { value: 'ALL', label: 'All' },
    { value: 'LEAVE', label: 'Leave' },
    { value: 'CREDIT', label: 'Credits' },
    { value: 'DEDUCTION', label: 'Deductions' },
];

export const LOG_STATUS_OPTIONS: {
    value: 'ANY' | 'DONE' | 'IN_REQUEST' | 'REJECTED' | 'CLOSED';
    label: string;
}[] = [
    { value: 'ANY', label: 'Any status' },
    { value: 'DONE', label: 'Approved or credited' },
    { value: 'IN_REQUEST', label: 'In request' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'CLOSED', label: 'Withdrawn or cancelled' },
];

/** A log row's Period: dates ("Tue 8 Dec – Wed 9 Dec · First half") or months ("Jan 2026 – Dec 2026"). */
export const logPeriodText = (
    period: { start: string; end: string } | null,
    unit: 'DAY' | 'MONTH',
    halfDay: 'FIRST_HALF' | 'SECOND_HALF' | 'HALF' | null
) => {
    if (!period) return '';
    if (unit === 'MONTH') {
        const start = dayjs(period.start).format('MMM YYYY');
        const end = dayjs(period.end).format('MMM YYYY');
        return start === end ? start : `${start} – ${end}`;
    }
    const dates =
        period.start === period.end
            ? dayDate(period.start)
            : `${dayDate(period.start)} – ${dayDate(period.end)}`;
    if (!halfDay) return dates;
    const half = { FIRST_HALF: 'First half', SECOND_HALF: 'Second half', HALF: 'Half day' }[
        halfDay
    ];
    return `${dates} · ${half}`;
};
