import dayjs from 'dayjs';

import {
    ApprovalBalance,
    ApprovalRow,
    DecisionAction,
    LeaveVersion,
    RequestTypeRef,
} from '../../types';
import { dayDate, daysText, formatDays } from '../leave/leaveText';

// ESS → My team: wording and small formatters for the approver screens, as in the prototype.

const day = (value: string | null | undefined) => (value ? String(value).slice(0, 10) : '');
export const datesText = (start?: string | null, end?: string | null) =>
    day(start) === day(end) ? dayDate(day(start)) : `${dayDate(day(start))} – ${dayDate(day(end))}`;
const typeName = (ref?: RequestTypeRef | null) =>
    !ref || ref.id === 'UNPAID' ? 'Loss of pay' : ref.name;
const halfText = (half?: string | null) =>
    half ? ` (${half === 'SECOND_HALF' ? 'second' : 'first'} half)` : '';
const versionText = (version?: LeaveVersion | null) =>
    version ? `${typeName(version.typeOfLeave)}, ${datesText(version.start, version.end)}` : '–';

/** The request in one line: "Annual Leave · Tue 8 Dec – Wed 9 Dec · 2 days". */
export const requestTitle = (row: ApprovalRow) => {
    if (row.kind === 'COMP_OFF') {
        const worked =
            row.compOff?.holidayName ||
            (row.compOff?.dayKind === 'HOLIDAY' ? 'public holiday' : 'weekly off');
        return `Comp off · worked ${dayDate(day(row.start))} (${worked})`;
    }
    if (row.kind === 'LEAVE') {
        return `${typeName(row.typeOfLeave)} · ${datesText(row.start, row.end)} · ${daysText(row.days)}${halfText(row.halfDaySelection)}`;
    }
    if (row.requestKind === 'CANCEL') {
        const whole = !row.leave || day(row.cancelFrom) <= day(row.leave.start);
        const what = whole
            ? datesText(row.leave?.start, row.leave?.end)
            : `from ${dayDate(day(row.cancelFrom))}`;
        return `Cancel ${typeName(row.leave?.typeOfLeave)} · ${what} · ${daysText(row.days)} back`;
    }
    return `Change leave · ${versionText(row.leave)} → ${versionText(row.change)} · ${daysText(row.change?.days ?? row.days)}`;
};

/** The request's label for popups: "leave request", "cancellation", "leave change". */
export const requestNoun = (row: ApprovalRow) => {
    if (row.kind === 'COMP_OFF') return 'comp off request';
    if (row.kind === 'LEAVE') return row.isUnpaidLeave ? 'loss of pay request' : 'leave request';
    return row.requestKind === 'CANCEL' ? 'cancellation' : 'leave change';
};

export const firstName = (name?: string | null) => (name || 'Employee').split(' ')[0];
export const initials = (name?: string | null) =>
    (name || '?')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part[0]?.toUpperCase())
        .join('');

/** "2 hours ago" within a week, the date after that. */
export const sentText = (at: string) => {
    const sent = dayjs(at);
    const minutes = dayjs().diff(sent, 'minute');
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
    return sent.format('D MMM YYYY');
};

/**
 * The balance line: "Annual Leave: 7 available now · 5 after this"; short → "short by 0.5
 * (would be loss of pay)" in red; a negative balance the company allows → amber.
 */
export const balanceLine = (
    balance?: ApprovalBalance | null
): { text: string; tone: 'normal' | 'short' | 'negative' } | null => {
    if (!balance) return null;
    if (balance.availableNow === undefined || balance.after === undefined || !balance.typeName) {
        return { text: balance.text, tone: 'normal' };
    }
    const head = `${balance.typeName}: ${formatDays(balance.availableNow)} available now · `;
    if (balance.short)
        return {
            text: `${head}short by ${formatDays(balance.shortBy)} (would be loss of pay)`,
            tone: 'short',
        };
    if (balance.after < 0)
        return {
            text: `${head}−${formatDays(-balance.after)} after this (negative balance)`,
            tone: 'negative',
        };
    return { text: `${head}${formatDays(balance.after)} after this`, tone: 'normal' };
};

export const DECISION_META: Record<
    DecisionAction,
    {
        title: (noun: string, name: string) => string;
        ok: string;
        placeholder: string;
        error: string;
        note: string;
    }
> = {
    APPROVE: {
        title: noun => `Approve ${noun}?`,
        ok: 'Approve',
        placeholder: 'Comment (optional)',
        error: '',
        note: 'Decisions are final and can’t be undone.',
    },
    REJECT: {
        title: noun => `Reject ${noun}?`,
        ok: 'Reject',
        placeholder: 'Tell them why it is rejected (required)',
        error: 'Add a comment explaining why.',
        note: 'Decisions are final and can’t be undone.',
    },
    UPDATE: {
        title: (_, name) => `Ask ${name} to update this`,
        ok: 'Send to employee',
        placeholder: 'What needs to change? (goes straight to the employee)',
        error: 'Add a short note so the employee knows what to update.',
        note: 'It goes straight back to the employee. When they resubmit, it starts again with their manager.',
    },
};

export const INBOX_FOOTNOTE =
    'Approving sends it on to the next approver set in Payroll settings, if there is one. ' +
    '“Ask for update” sends it straight back to the employee; when they resubmit, it comes back to you.';
