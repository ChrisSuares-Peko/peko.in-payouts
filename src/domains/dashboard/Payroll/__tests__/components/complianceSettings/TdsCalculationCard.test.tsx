import React from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import TdsCalculationCard from '../../../components/complianceSettings/TdsCalculationCard';
import { TdsCalculation } from '../../../types/complianceSettings/complianceSettingsType';
import { salaryTdsSection, sampleSchedule, taxRoundingSection } from '../../../utils/tds/tdsSchedule';

const hook = vi.hoisted(() => ({ value: {} as any }));
vi.mock('../../../hooks/complianceSettings/useTdsCalculationApi', () => ({ default: () => hook.value }));

const saved: TdsCalculation = {
    yearRounding: 'EXACT',
    monthlyRule: 'AUTO',
    adjustMonth: 3,
    adjustMonthLabel: 'March 2027',
    adjustMonthOptions: [
        { month: 12, year: 2026, label: 'December 2026' },
        { month: 1, year: 2027, label: 'January 2027' },
        { month: 2, year: 2027, label: 'February 2027' },
        { month: 3, year: 2027, label: 'March 2027' },
    ],
    fy: '2026-27',
};

const tdsColumn = () =>
    Array.from(screen.getByTestId('tds-sample-table').querySelectorAll('tbody tr')).map(
        row => row.querySelectorAll('td')[3].textContent
    );
const radio = (value: string) => document.querySelector(`input[type="radio"][value="${value}"]`) as HTMLInputElement;

describe('sampleSchedule — expected results for ₹1,30,894', () => {
    const tds = (settings: any) => sampleSchedule(130894, settings).rows.map(r => r.tds);

    it('Exact + Adjust automatically', () => {
        expect(tds({ yearRounding: 'EXACT', monthlyRule: 'AUTO', adjustMonth: 3 })).toEqual([
            10908, 10908, 10908, 10908, 10908, 10908, 10908, 10908, 10908, 10907, 10908, 10907,
        ]);
    });
    it('Exact + adjust in March / December', () => {
        expect(tds({ yearRounding: 'EXACT', monthlyRule: 'MONTH', adjustMonth: 3 })[11]).toBe(10906);
        const december = tds({ yearRounding: 'EXACT', monthlyRule: 'MONTH', adjustMonth: 12 });
        expect(december[8]).toBe(10906);
        expect(december.filter(t => t === 10908)).toHaveLength(11);
    });
    it('Nearest ₹10', () => {
        expect(sampleSchedule(130894, { yearRounding: 'TEN', monthlyRule: 'AUTO', adjustMonth: 3 }).total).toBe(130890);
        expect(tds({ yearRounding: 'TEN', monthlyRule: 'MONTH', adjustMonth: 3 })[11]).toBe(10902);
    });
});

describe('labels', () => {
    it('Section 392 (earlier 192) and Section 516 from Tax Year 2026-27 only', () => {
        expect(salaryTdsSection('2026-27')).toBe('Section 392 (earlier 192)');
        expect(salaryTdsSection('2025-26')).toBe('Section 192');
        expect(taxRoundingSection('2026-27')).toBe('Section 516, earlier 288B');
        expect(taxRoundingSection('2025-26')).toBe('Section 288B');
    });
});

describe('TdsCalculationCard', () => {
    const saveCalculation = vi.fn().mockResolvedValue(true);
    beforeEach(() => {
        saveCalculation.mockClear();
        hook.value = { calculation: saved, loading: false, saving: false, saveCalculation };
    });

    it('shows the saved setting and Save disabled with the month dropdown off', () => {
        render(<TdsCalculationCard />);
        expect(radio('EXACT').checked).toBe(true);
        expect(radio('AUTO').checked).toBe(true);
        expect(screen.getByTestId('tds-calculation-save')).toBeDisabled();
        expect(screen.getByTestId('tds-adjust-month').className).toContain('ant-select-disabled');
        expect(screen.getByTestId('tds-sample-total')).toHaveTextContent('₹1,30,894');
    });

    it('explains both settings and all four options on the card, with no link or info icon', () => {
        const { container } = render(<TdsCalculationCard />);
        expect(screen.getByTestId('tds-calculation-intro')).toHaveTextContent(
            "How an employee's income tax for the year is rounded, and how it is deducted from the monthly salaries. The sample calculation follows your choices."
        );

        const year = screen.getByTestId('tds-year-rounding-help');
        expect(year).toHaveTextContent(
            "The total income tax worked out on an employee's salary for the tax year. The monthly TDS is deducted from this amount."
        );
        expect(year).toHaveTextContent('Exact amount');
        expect(year).toHaveTextContent(
            'Nothing is rounded to ₹10. The tax is rounded to the nearest rupee: ₹1,30,894.40 becomes ₹1,30,894.'
        );
        expect(year).toHaveTextContent('Round to the nearest ₹10');
        expect(year).toHaveTextContent(
            'Taxable income and the tax are both rounded to the nearest ₹10 (Section 516 of the Income-tax Act): ₹1,30,894.40 becomes ₹1,30,890.'
        );

        const monthly = screen.getByTestId('tds-monthly-rule-help');
        expect(monthly).toHaveTextContent(
            'How the tax for the year is spread over the salary months. The total deducted in the year is the same either way.'
        );
        expect(monthly).toHaveTextContent('Adjust automatically');
        expect(monthly).toHaveTextContent(
            'Every month, the tax still to deduct is divided by the months left. The TDS can differ by ₹1 from one month to the next.'
        );
        expect(monthly).toHaveTextContent('Round to nearest rupee, adjust in a month you choose');
        expect(monthly).toHaveTextContent(
            'The same TDS every month. The month you choose takes the small difference left by rounding.'
        );

        expect(container.querySelector('a')).toBeNull();
        expect(container.querySelector('.anticon-info-circle')).toBeNull();
    });

    it('updates the sample as soon as an option is selected, and enables Save', () => {
        render(<TdsCalculationCard />);
        fireEvent.click(radio('TEN'));
        expect(screen.getByTestId('tds-sample-total')).toHaveTextContent('₹1,30,890');
        expect(screen.getByTestId('tds-calculation-save')).toBeEnabled();

        fireEvent.click(radio('MONTH'));
        expect(tdsColumn()[11]).toBe('₹10,902');
        expect(screen.getByTestId('tds-adjust-month').className).not.toContain('ant-select-disabled');
        expect(screen.getByTestId('tds-sample-rule')).toHaveTextContent('The same figure repeats, and March takes what is left');
    });

    it('selecting back the saved options disables Save again', () => {
        render(<TdsCalculationCard />);
        fireEvent.click(radio('TEN'));
        fireEvent.click(radio('EXACT'));
        expect(screen.getByTestId('tds-calculation-save')).toBeDisabled();
    });
});
