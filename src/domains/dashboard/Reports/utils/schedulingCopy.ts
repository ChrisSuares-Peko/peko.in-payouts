import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

import { weekDay } from './data';

dayjs.extend(customParseFormat);

export type ScheduleKind = 'daily' | 'weekly' | 'monthly';

export interface ScheduleMeta {
    kind: ScheduleKind;
    label: string;
    sendsOn: string;
    covers: string;
}

export const SCHEDULE_META: Record<string, ScheduleMeta> = {
    'Daily Scheduler': {
        kind: 'daily',
        label: 'Daily report',
        sendsOn: 'Sent every day at the time you pick',
        covers: "the previous day's transactions",
    },
    'Weekly Scheduler': {
        kind: 'weekly',
        label: 'Weekly report',
        sendsOn: 'Sent once a week on the day and time you pick',
        covers: 'the previous 7 days of transactions',
    },
    'Monthly Scheduler': {
        kind: 'monthly',
        label: 'Monthly report',
        sendsOn: 'Sent on the 2nd of every month at the time you pick',
        covers: "the previous month's transactions",
    },
};

const FALLBACK_META: ScheduleMeta = {
    kind: 'daily',
    label: 'Report',
    sendsOn: 'Sent at the time you pick',
    covers: 'your transactions',
};

export const scheduleMetaOf = (title: string): ScheduleMeta =>
    SCHEDULE_META[title] ?? { ...FALLBACK_META, label: title };

export const formatScheduleTime = (time?: string | false | null) => {
    if (!time) return null;
    const parsed = dayjs(time, 'HH:mm', true);
    return parsed.isValid() ? parsed.format('h:mm A') : time;
};

export const weekDayLabel = (value?: string | false | null) =>
    weekDay.find(day => day.value === String(value))?.label ?? null;

export const PICK_TIME_HINT = 'Pick a send time to set this schedule.';

const recipientsPhrase = (count: number) => {
    if (count === 0) return 'no recipients yet';
    return count === 1 ? '1 recipient' : `${count} recipients`;
};

type DayValue = string | false | null | undefined;

const WHEN_BY_KIND: Record<ScheduleKind, (at: string, day: DayValue) => string> = {
    daily: at => `every day at ${at} IST`,
    weekly: (at, day) => `every ${weekDayLabel(day) ?? 'Sunday'} at ${at} IST`,
    monthly: at => `on the 2nd of every month at ${at} IST`,
};

export const scheduleSummary = ({
    title,
    time,
    day,
    recipients,
}: {
    title: string;
    time?: string | false | null;
    day?: DayValue;
    recipients: number;
}) => {
    const at = formatScheduleTime(time);
    if (!at) return PICK_TIME_HINT;
    const { kind } = scheduleMetaOf(title);
    return `Sends ${WHEN_BY_KIND[kind](at, day)} to ${recipientsPhrase(recipients)}.`;
};
