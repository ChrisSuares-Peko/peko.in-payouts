// Mirror of the payroll service's services/tdsSchedule.js — the sample on Compliance
// Settings > TDS > TDS calculation must show exactly what the payroll run will deduct.
// Keep the two in step.
import type { TdsMonthlyRule, TdsYearRounding } from '../../types/complianceSettings/complianceSettingsType';

export type TdsCalculationSettings = {
    yearRounding: TdsYearRounding;
    monthlyRule: TdsMonthlyRule;
    adjustMonth: number;
};

export type TdsSampleRow = { month: number; taxLeft: number; monthsLeft: number; tds: number };

export const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];

// The example in the prototype.
export const SAMPLE_YEAR_TAX = 130894;

// amount ÷ parts to the rupee, exactly half rounding up.
export const divideHalfUp = (amount: number, parts: number) => {
    const whole = Math.max(0, Math.round(Number(amount) || 0));
    const n = Math.max(1, Math.round(Number(parts) || 1));
    return Math.floor((2 * whole + n) / (2 * n));
};

// Worked in paise so ₹1,30,894.60 rounds to ₹1,30,890 under "nearest ₹10".
export const roundYearTax = (totalTax: number, yearRounding: TdsYearRounding) => {
    const paise = Math.max(0, Math.round((Number(totalTax) || 0) * 100));
    if (yearRounding === 'TEN') return Math.floor((paise + 500) / 1000) * 10;
    return Math.floor((paise + 50) / 100);
};

// April = 0 … March = 11.
const indexInTaxYear = (month: number) => (month + 8) % 12;

// Twelve months, April to March, with no changes during the year.
export const sampleSchedule = (totalTax: number, settings: TdsCalculationSettings) => {
    const yearTax = roundYearTax(totalTax, settings.yearRounding);
    const adjustIndex = settings.monthlyRule === 'MONTH' ? indexInTaxYear(settings.adjustMonth) : -1;
    const rows: TdsSampleRow[] = [];
    let deducted = 0;
    let figure = 0;
    for (let i = 0; i < 12; i += 1) {
        const month = ((i + 3) % 12) + 1;
        const taxLeft = yearTax - deducted;
        const monthsLeft = 12 - i;
        let tds: number;
        if (monthsLeft === 1) tds = taxLeft;
        else if (settings.monthlyRule === 'AUTO') tds = divideHalfUp(taxLeft, monthsLeft);
        else {
            if (i === 0) figure = divideHalfUp(taxLeft, monthsLeft);
            tds = i === adjustIndex ? Math.max(0, taxLeft - figure * (monthsLeft - 1)) : Math.min(figure, taxLeft);
        }
        rows.push({ month, taxLeft, monthsLeft, tds });
        deducted += tds;
    }
    return { yearTax, rows, total: deducted };
};

const fyStartYear = (fy?: string | null) => parseInt(String(fy || '').slice(0, 4), 10) || 0;

// Income-tax Act, 2025: salary TDS is Section 392 and rounding Section 516 from Tax Year
// 2026-27; earlier years keep the 1961 Act's 192 / 288A / 288B.
export const isIncomeTaxAct2025Year = (fy?: string | null) => fyStartYear(fy) >= 2026;

export const salaryTdsSection = (fy?: string | null) =>
    isIncomeTaxAct2025Year(fy) ? 'Section 392 (earlier 192)' : 'Section 192';

// Short form for tags: "Sec 392 (earlier 192)" / "Sec 192".
export const salaryTdsSectionShort = (fy?: string | null) =>
    isIncomeTaxAct2025Year(fy) ? 'Sec 392 (earlier 192)' : 'Sec 192';

// The rebate in TDS Details, Step 4: "Sec 156 · 87A" from Tax Year 2026-27 (Income-tax
// Act, 2025), "Section 87A" before.
export const rebateSectionShort = (fy?: string | null) =>
    isIncomeTaxAct2025Year(fy) ? 'Sec 156 · 87A' : 'Section 87A';

// Rounding of taxable (total) income to the nearest ₹10.
export const incomeRoundingSection = (fy?: string | null) =>
    isIncomeTaxAct2025Year(fy) ? 'Section 516, earlier 288A' : 'Section 288A';

// Rounding of the year's tax to the nearest ₹10.
export const taxRoundingSection = (fy?: string | null) =>
    isIncomeTaxAct2025Year(fy) ? 'Section 516, earlier 288B' : 'Section 288B';

// Tax year of a calendar month, "YYYY-YY".
export const fyForMonth = (month: number, year: number) => {
    const start = month >= 4 ? year : year - 1;
    return `${start}-${String(start + 1).slice(-2)}`;
};
