import { describe, expect, it } from 'vitest';

import { formatDuration } from '../../utils/formatDuration';

describe('formatDuration', () => {
    it('formats an "HH:MM" duration as hours and minutes', () => {
        expect(formatDuration('10:30')).toBe('10 hr 30 min');
    });

    it('strips a trailing "hrs" / "hr" suffix, case-insensitively', () => {
        expect(formatDuration('08:15 hrs')).toBe('8 hr 15 min');
        expect(formatDuration('02:05 Hr')).toBe('2 hr 5 min');
    });

    it('defaults minutes to 0 when only hours are given', () => {
        expect(formatDuration('7')).toBe('7 hr 0 min');
    });

    it('returns the input unchanged when it cannot be parsed', () => {
        expect(formatDuration('N/A')).toBe('N/A');
        expect(formatDuration('abc hrs')).toBe('abc hrs');
    });
});
