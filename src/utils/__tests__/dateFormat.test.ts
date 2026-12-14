import { describe, expect, it } from 'vitest';

import { formatShortDate, formatShortDateTime, formatWaiting } from '../dateFormat';

describe('formatShortDate', () => {
    it('prints the day, short month and year in IST', () => {
        expect(formatShortDate('2026-11-26T13:06:00.000Z')).toBe('26 Nov 2026');
        expect(formatShortDate(new Date('2026-01-05T00:00:00.000Z'))).toBe('05 Jan 2026');
    });

    it('rolls over to the next day for a late UTC evening', () => {
        expect(formatShortDate('2026-11-30T20:30:00.000Z')).toBe('01 Dec 2026');
    });

    it('prints a dash for nothing or rubbish', () => {
        expect(formatShortDate(null)).toBe('-');
        expect(formatShortDate(undefined)).toBe('-');
        expect(formatShortDate('')).toBe('-');
        expect(formatShortDate('not a date')).toBe('-');
    });
});

describe('formatShortDateTime', () => {
    it('adds a 12-hour clock in IST', () => {
        expect(formatShortDateTime('2026-11-26T13:06:00.000Z')).toBe('26 Nov 2026, 06:36 PM');
        expect(formatShortDateTime('2026-11-26T03:50:00.000Z')).toBe('26 Nov 2026, 09:20 AM');
    });

    it('prints a dash for nothing', () => {
        expect(formatShortDateTime(null)).toBe('-');
    });
});

describe('formatWaiting', () => {
    const now = new Date('2026-11-30T12:00:00.000Z');

    it('counts minutes under an hour', () => {
        expect(formatWaiting('2026-11-30T11:48:00.000Z', now)).toBe('12 min');
        expect(formatWaiting('2026-11-30T12:00:00.000Z', now)).toBe('0 min');
    });

    it('counts hours under a day', () => {
        expect(formatWaiting('2026-11-30T06:00:00.000Z', now)).toBe('6 hours');
        expect(formatWaiting('2026-11-30T10:59:00.000Z', now)).toBe('1 hour');
    });

    it('counts days after that', () => {
        expect(formatWaiting('2026-11-28T12:00:00.000Z', now)).toBe('2 days');
        expect(formatWaiting('2026-11-29T11:00:00.000Z', now)).toBe('1 day');
    });

    it('never goes negative and dashes a missing start', () => {
        expect(formatWaiting('2026-12-01T12:00:00.000Z', now)).toBe('0 min');
        expect(formatWaiting(null, now)).toBe('-');
    });
});
