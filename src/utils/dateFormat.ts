import dayjs from 'dayjs';

const DateOnlyConfig: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
};

const DateTimeConfig: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hour12: true, // For AM/PM format
};

const TimeConfig: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: 'numeric',
    hour12: true, // For AM/PM format
};

type FormattedDateFn = (datetime: Date) => string;

type FormattedDateTimeFn = (datetime: Date) => string;

export const formattedDateOnly: FormattedDateFn = datetime =>
    datetime.toLocaleString('en-US', DateOnlyConfig);

export const formattedDateWithDefault: FormattedDateFn = datetime =>
    datetime.toLocaleString('en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

export const formattedDateTime: FormattedDateTimeFn = datetime =>
    datetime?.toLocaleString('en-US', DateTimeConfig);

export const formattedTime: FormattedDateFn = datetime =>
    datetime.toLocaleString('en-US', TimeConfig);

// Output Format: "December 31, 2024 at 3:37 PM"
export const formatCompleteDate = (date: string | Date | undefined): string => {
    if (!date) return ''; // Handle undefined or null date gracefully
    return dayjs(date).format('MMMM D, YYYY [at] h:mm A');
};

// "YYYY-MM-DD" (e.g., "2024-10-27") to "27 October 2024".
export const formattedTimetoText: FormattedDateFn = datetime => {
    const date = new Date(datetime);
    return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(date);
};

export const formatToDDMMYYYY = (datetime: string | Date): string =>
    dayjs(datetime).format('DD/MM/YYYY');

export const formatToDDMMMYYYY = (datetime: string | Date): string =>
    dayjs(datetime).format('DD MMM YYYY');
const IST_TIME_ZONE = 'Asia/Kolkata';

type DateInput = string | number | Date | null | undefined;

const toDate = (value: DateInput): Date | null => {
    if (value === null || value === undefined || value === '') return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const istParts = (date: Date, withTime: boolean): Record<string, string> =>
    new Intl.DateTimeFormat('en-US', {
        timeZone: IST_TIME_ZONE,
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: true } : {}),
    })
        .formatToParts(date)
        .reduce<Record<string, string>>((acc, part) => ({ ...acc, [part.type]: part.value }), {});

export const formatShortDate = (value: DateInput): string => {
    const date = toDate(value);
    if (!date) return '-';
    const p = istParts(date, false);
    return `${p.day} ${p.month} ${p.year}`;
};

export const formatShortDateTime = (value: DateInput): string => {
    const date = toDate(value);
    if (!date) return '-';
    const p = istParts(date, true);
    return `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute} ${p.dayPeriod.toUpperCase()}`;
};

export const formatWaiting = (from: DateInput, now: Date = new Date()): string => {
    const start = toDate(from);
    if (!start) return '-';
    const minutes = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 60000));
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    const days = Math.floor(hours / 24);
    return `${days} ${days === 1 ? 'day' : 'days'}`;
};
