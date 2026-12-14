import { describe, expect, it } from 'vitest';

import { affectedMonthsText, statusChangeConfirmation } from '../../../utils/orgSettings/statutoryDeductionRows';

// Company switches (EPF, ESI, Professional Tax, LWF) apply to every salary not marked as
// Paid — the confirmation, on and off alike, lists each month that changes and no employee.
const januaryAndApril = [
    { month: 1, year: 2027, partiallyPaid: false },
    { month: 4, year: 2027, partiallyPaid: false },
];

describe('statusChangeConfirmation', () => {
    it('EPF off', () => {
        expect(statusChangeConfirmation('EPF', false, januaryAndApril)).toEqual({
            title: 'Turn EPF off for this establishment?',
            description:
                'PF is removed from every salary not marked as Paid. Salaries already paid keep their PF. ' +
                'Months that change: January 2027, April 2027 and every later month.',
        });
    });

    it('EPF on', () => {
        expect(statusChangeConfirmation('EPF', true, januaryAndApril)).toEqual({
            title: 'Turn EPF on for this establishment?',
            description:
                'PF is added to every salary not marked as Paid. Salaries already paid do not change. ' +
                'Months that change: January 2027, April 2027 and every later month.',
        });
    });

    it.each(['ESI', 'Professional Tax', 'LWF'])('%s uses its own name', label => {
        const off = statusChangeConfirmation(label, false, januaryAndApril);
        expect(off.title).toBe(`Turn ${label} off for this establishment?`);
        expect(off.description).toContain(`${label} is removed from every salary not marked as Paid.`);
        expect(off.description).toContain(`Salaries already paid keep their ${label}.`);
        const on = statusChangeConfirmation(label, true, januaryAndApril);
        expect(on.title).toBe(`Turn ${label} on for this establishment?`);
        expect(on.description).toContain(`${label} is added to every salary not marked as Paid.`);
    });
});

describe('affectedMonthsText', () => {
    it('lists a partly paid month', () => {
        expect(
            affectedMonthsText([
                { month: 11, year: 2026, partiallyPaid: true },
                { month: 12, year: 2026, partiallyPaid: false },
            ])
        ).toBe(
            'Months that change: November 2026 (partly paid — only its unpaid salaries), December 2026 and every later month.'
        );
    });

    it('only the current month', () => {
        expect(affectedMonthsText([{ month: 12, year: 2026, partiallyPaid: false }])).toBe(
            'Months that change: December 2026 and every later month.'
        );
    });

    it('before the months have loaded', () => {
        expect(affectedMonthsText(undefined)).toBe('Months that change: every month not yet paid.');
    });
});
