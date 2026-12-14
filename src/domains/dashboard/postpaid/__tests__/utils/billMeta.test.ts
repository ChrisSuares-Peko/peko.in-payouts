import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import {
    billPath,
    billStatusMeta,
    currentBillPath,
    periodLabel,
    shortPeriodLabel,
    statementPath,
    yearOptions,
} from '../../utils/billMeta';

const today = dayjs('2026-12-02');

describe('billMeta', () => {
    it('builds the bill and statement paths', () => {
        expect(billPath('2026-11')).toBe('/postpaid/bills/2026-11');
        expect(currentBillPath()).toBe('/postpaid/bills/current');
        expect(statementPath('2026-11')).toBe('/postpaid/bills/2026-11/statement');
    });

    it('labels a bill by how close the due date is and how it was paid', () => {
        const open = {
            status: 'open' as const,
            dueDate: '2026-12-05',
            daysLate: null,
            issued: true,
        };

        expect(billStatusMeta(open, today)).toEqual({ tone: 'warning', label: 'Due in 3 days' });
        expect(billStatusMeta({ ...open, dueDate: '2026-12-03' }, today).label).toBe(
            'Due in 1 day'
        );
        expect(billStatusMeta({ ...open, dueDate: '2026-12-02' }, today).label).toBe('Due today');
        expect(billStatusMeta({ ...open, dueDate: '2026-12-01' }, today).label).toBe('Past due');
        expect(billStatusMeta({ ...open, status: 'overdue' }, today).label).toBe('Overdue');
        expect(billStatusMeta({ ...open, status: 'partiallyPaid' }, today).label).toBe(
            'Partly paid'
        );
        expect(billStatusMeta({ ...open, status: 'paid', daysLate: 0 }, today)).toEqual({
            tone: 'success',
            label: 'Paid',
        });
        expect(billStatusMeta({ ...open, status: 'paid', daysLate: 2 }, today)).toEqual({
            tone: 'warning',
            label: 'Paid late',
        });
        expect(billStatusMeta({ ...open, issued: false }, today)).toEqual({
            tone: 'neutral',
            label: 'Not issued yet',
        });
    });

    it('formats the period and lists the years since activation', () => {
        expect(periodLabel({ periodStart: '2026-11-01', periodEnd: '2026-11-30' })).toBe(
            '01 Nov 2026 to 30 Nov 2026'
        );
        expect(shortPeriodLabel({ periodStart: '2026-11-01', periodEnd: '2026-11-30' })).toBe(
            '1–30 Nov 2026'
        );
        expect(shortPeriodLabel({ periodStart: '2026-10-28', periodEnd: '2026-11-27' })).toBe(
            '28 Oct – 27 Nov 2026'
        );
        expect(shortPeriodLabel({ periodStart: '2026-12-28', periodEnd: '2027-01-27' })).toBe(
            '28 Dec 2026 – 27 Jan 2027'
        );
        expect(yearOptions('2024-06-01T00:00:00.000Z', today)).toEqual([
            { label: 'All years', value: '' },
            { label: '2026', value: '2026' },
            { label: '2025', value: '2025' },
            { label: '2024', value: '2024' },
        ]);
    });
});
