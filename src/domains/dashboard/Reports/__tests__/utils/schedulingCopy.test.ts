import { describe, expect, it } from 'vitest';

import {
    formatScheduleTime,
    PICK_TIME_HINT,
    scheduleMetaOf,
    scheduleSummary,
    weekDayLabel,
} from '../../utils/schedulingCopy';

describe('schedulingCopy', () => {
    it('names each schedule in plain words and says what it covers', () => {
        expect(scheduleMetaOf('Daily Scheduler')).toMatchObject({
            kind: 'daily',
            label: 'Daily report',
            covers: "the previous day's transactions",
        });
        expect(scheduleMetaOf('Weekly Scheduler')).toMatchObject({
            kind: 'weekly',
            label: 'Weekly report',
        });
        expect(scheduleMetaOf('Monthly Scheduler')).toMatchObject({
            kind: 'monthly',
            label: 'Monthly report',
            sendsOn: 'Sent on the 2nd of every month at the time you pick',
        });
        expect(scheduleMetaOf('Something Else')).toMatchObject({
            kind: 'daily',
            label: 'Something Else',
        });
    });

    it('shows the saved 24-hour time as a 12-hour clock', () => {
        expect(formatScheduleTime('09:05')).toBe('9:05 AM');
        expect(formatScheduleTime('17:30')).toBe('5:30 PM');
        expect(formatScheduleTime('')).toBeNull();
        expect(formatScheduleTime(false)).toBeNull();
        expect(formatScheduleTime('not a time')).toBe('not a time');
    });

    it('turns the stored weekday number into its name', () => {
        expect(weekDayLabel('0')).toBe('Sunday');
        expect(weekDayLabel('5')).toBe('Friday');
        expect(weekDayLabel('')).toBeNull();
        expect(weekDayLabel(false)).toBeNull();
    });

    it('sums the schedule up in one sentence', () => {
        expect(
            scheduleSummary({ title: 'Daily Scheduler', time: '09:00', day: '', recipients: 2 })
        ).toBe('Sends every day at 9:00 AM IST to 2 recipients.');
        expect(
            scheduleSummary({ title: 'Weekly Scheduler', time: '18:15', day: '1', recipients: 1 })
        ).toBe('Sends every Monday at 6:15 PM IST to 1 recipient.');
        expect(
            scheduleSummary({ title: 'Weekly Scheduler', time: '18:15', day: '', recipients: 0 })
        ).toBe('Sends every Sunday at 6:15 PM IST to no recipients yet.');
        expect(
            scheduleSummary({ title: 'Monthly Scheduler', time: '07:00', day: '', recipients: 3 })
        ).toBe('Sends on the 2nd of every month at 7:00 AM IST to 3 recipients.');
    });

    it('asks for a time before anything else', () => {
        expect(scheduleSummary({ title: 'Daily Scheduler', time: '', recipients: 2 })).toBe(
            PICK_TIME_HINT
        );
    });
});
