import dayjs, { Dayjs } from 'dayjs';

import { paths } from '@src/routes/paths';

import { HolidayInput } from '../../../api/publicHolidays';

// Public holidays: date wording and the same checks the server makes (payroll
// utils/holidayRules.js), so HR sees a problem next to the field before saving.

export const MAX_HOLIDAY_DAYS = 31;

// Payroll settings › Leave Policies › Public holidays, and its bulk upload preview page.
export const PUBLIC_HOLIDAYS_PATH = `/${paths.payroll.index}/${paths.payroll.payrollSettings}?activeTab=5&leaveTab=holidays`;
export const PUBLIC_HOLIDAYS_PREVIEW_PATH = `/${paths.payroll.index}/${paths.payroll.payrollSettings}/public-holidays/${paths.payroll.bulkUpload}`;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// "2026-01-26" → a Dayjs, or null when it isn't a YYYY-MM-DD date.
export const toDay = (value?: string | null): Dayjs | null => {
    if (!value || !ISO_DATE.test(value)) return null;
    const day = dayjs(value);
    return day.isValid() ? day : null;
};
export const toIso = (day: Dayjs | null) => (day ? day.format('YYYY-MM-DD') : '');

// "Mon, 26 Jan 2026"
export const longDate = (value: string) => toDay(value)?.format('ddd, D MMM YYYY') ?? value;

// One day: "Mon, 26 Jan 2026". Range: "Mon, 9 Nov – Wed, 11 Nov 2026" (year once when shared).
export const dateRangeText = (from: string, to: string) => {
    const start = toDay(from);
    const end = toDay(to);
    if (!start || !end || start.isSame(end, 'day')) return longDate(from);
    if (start.year() === end.year())
        return `${start.format('ddd, D MMM')} – ${end.format('ddd, D MMM YYYY')}`;
    return `${start.format('ddd, D MMM YYYY')} – ${end.format('ddd, D MMM YYYY')}`;
};

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export const EMPTY_HOLIDAY: HolidayInput = { name: '', from: '', to: '', reminder: '' };

export type HolidayErrors = Partial<Record<keyof HolidayInput, string>>;

// A holiday that has started (first day today or earlier) needs no reminder.
export const hasStarted = (from: string, today: string) => {
    const start = toDay(from);
    const now = toDay(today);
    return !!start && !!now && !start.isAfter(now, 'day');
};

// `saved` is the holiday as it was before editing: with the same dates and reminder (e.g. only
// the name changed), an old reminder date that's now in the past is accepted.
export const validateHoliday = (
    input: HolidayInput,
    today: string,
    saved?: HolidayInput | null
): HolidayErrors => {
    const errors: HolidayErrors = {};
    const keepsReminder =
        !!saved?.reminder &&
        saved.from === input.from &&
        (saved.to || saved.from) === (input.to || input.from) &&
        saved.reminder === input.reminder;
    if (!input.name.trim()) errors.name = 'Holiday name is missing';
    const start = toDay(input.from);
    const end = toDay(input.to) ?? start;
    if (!start) errors.from = 'Pick the start date';
    if (start && end) {
        if (end.isBefore(start, 'day')) errors.to = 'End date is before the start date';
        else if (end.diff(start, 'day') + 1 > MAX_HOLIDAY_DAYS)
            errors.to = `More than ${MAX_HOLIDAY_DAYS} days long`;
        if (!hasStarted(input.from, today)) {
            const reminder = toDay(input.reminder);
            const now = toDay(today);
            if (!reminder) errors.reminder = 'Pick the reminder date';
            else if (reminder.isAfter(start, 'day'))
                errors.reminder = 'Reminder date is after the start date';
            else if (now && !keepsReminder && reminder.isBefore(now, 'day')) {
                errors.reminder = 'Reminder date is in the past';
            }
        }
    }
    return errors;
};
