import dayjs from 'dayjs';

import { ApprovedLeaveRow } from '../../api/leaveApis/hrApprovedLeave';

// Payroll → Leave → Leaves: small formatters, as in the prototype.

const days = (value: number) => `${Math.round(value * 100) / 100} ${value === 1 ? 'day' : 'days'}`;

/** "1 day", "Half day (first)", "2.5 days (second halves)". */
export const durationText = (
    row: Pick<ApprovedLeaveRow, 'start' | 'end' | 'days' | 'halfDaySelection'>
) => {
    if (!row.halfDaySelection) return days(row.days);
    const which = row.halfDaySelection === 'SECOND_HALF' ? 'second' : 'first';
    return row.start === row.end ? `Half day (${which})` : `${days(row.days)} (${which} halves)`;
};

/** "Tue 8 Dec – Wed 9 Dec". */
export const leaveDatesText = (start: string, end: string) =>
    start === end
        ? dayjs(start).format('ddd D MMM')
        : `${dayjs(start).format('ddd D MMM')} – ${dayjs(end).format('ddd D MMM')}`;

export const STATE_META: Record<ApprovedLeaveRow['state'], { label: string; color: string }> = {
    upcoming: { label: 'Upcoming', color: 'success' },
    now: { label: 'On leave now', color: 'processing' },
    taken: { label: 'Taken', color: 'default' },
};

export const WHEN_OPTIONS = [
    { value: 'all', label: 'All' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'now', label: 'On leave now' },
    { value: 'taken', label: 'Taken' },
];
