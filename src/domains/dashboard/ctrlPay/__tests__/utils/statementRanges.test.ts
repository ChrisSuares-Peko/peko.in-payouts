import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import { customRange, presetRange } from '../../utils/statementRanges';

describe('presetRange', () => {
    const now = dayjs('2026-10-19T14:00:00');

    it('resolves the month presets', () => {
        expect(presetRange('thisMonth', now)).toEqual({ from: '2026-10-01', to: '2026-10-19' });
        expect(presetRange('lastMonth', now)).toEqual({ from: '2026-09-01', to: '2026-09-30' });
        expect(presetRange('lastMonth', dayjs('2027-01-05'))).toEqual({
            from: '2026-12-01',
            to: '2026-12-31',
        });
    });

    it('counts the last 30 days including today', () => {
        expect(presetRange('last30Days', now)).toEqual({ from: '2026-09-20', to: '2026-10-19' });
    });

    it('starts the financial year on 1 April', () => {
        expect(presetRange('thisFinancialYear', now)).toEqual({
            from: '2026-04-01',
            to: '2026-10-19',
        });
        expect(presetRange('thisFinancialYear', dayjs('2027-02-10'))).toEqual({
            from: '2026-04-01',
            to: '2027-02-10',
        });
        expect(presetRange('thisFinancialYear', dayjs('2026-04-01'))).toEqual({
            from: '2026-04-01',
            to: '2026-04-01',
        });
    });
});

describe('customRange', () => {
    it('formats picked dates as API dates', () => {
        expect(customRange(dayjs('2026-08-06'), dayjs('2026-09-19'))).toEqual({
            from: '2026-08-06',
            to: '2026-09-19',
        });
    });
});
