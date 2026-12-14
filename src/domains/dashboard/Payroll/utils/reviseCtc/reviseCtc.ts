import dayjs from 'dayjs';

// Shared by the profile's Revise CTC modal and the bulk Revise CTC page.
export const REVISE_CTC_REASONS = [
    'Annual Appraisal',
    'Promotion',
    'Market Correction',
    'Retention',
    'Role Change',
    'Statutory PF ceiling adjustment',
    'Other',
];
export const REVISE_CTC_REASON_OPTIONS = REVISE_CTC_REASONS.map(r => ({ label: r, value: r }));

// /payroll/employees/revise-ctc?preset=pf-ceiling — opened from the Review Salary Details strip.
export const PF_CEILING_PRESET_PARAM = 'pf-ceiling';

// "17 Sep 2026" — the effective-date format used across Revise CTC.
export const REVISION_DATE_FORMAT = 'D MMM YYYY';
export const formatRevisionDate = (date: string | Date | dayjs.Dayjs) => dayjs(date).format(REVISION_DATE_FORMAT);

// "₹1,47,767" — whole rupees, Indian grouping, sign kept.
export const formatRupees = (amount: number) => {
    const rounded = Math.round(amount);
    const sign = rounded < 0 ? '-' : '';
    return `${sign}₹${Math.abs(rounded).toLocaleString('en-IN')}`;
};

export type RevisionRuleType = 'PERCENT' | 'FIXED' | 'PF_CEILING';

export interface RevisionRule {
    type: RevisionRuleType;
    // PERCENT: % of current CTC; FIXED: ₹ a year. Unused for PF_CEILING.
    value: number | null;
}

// The new annual CTC the rule gives a row, in whole rupees — or null while the rule (or
// the row's current CTC) isn't there yet. PF_CEILING adds the row's own extra employer PF.
export const ruleNewCtc = (
    rule: RevisionRule,
    currentAnnualCTC: number | null,
    pfCeilingAnnualIncrease?: number | null
): number | null => {
    if (currentAnnualCTC == null || !(currentAnnualCTC > 0)) return null;
    if (rule.type === 'PF_CEILING') {
        return pfCeilingAnnualIncrease != null ? Math.round(currentAnnualCTC + pfCeilingAnnualIncrease) : null;
    }
    if (rule.value == null || Number.isNaN(rule.value)) return null;
    if (rule.type === 'PERCENT') return Math.round(currentAnnualCTC * (1 + rule.value / 100));
    return Math.round(currentAnnualCTC + rule.value);
};

// "CTC up by 10%", "CTC down by ₹50,000 a year", "CTC up by the employer's extra PF".
export const describeRule = (rule: RevisionRule) => {
    if (rule.type === 'PF_CEILING') return "CTC up by the employer's extra PF";
    const value = rule.value ?? 0;
    const direction = value < 0 ? 'down' : 'up';
    if (rule.type === 'PERCENT') return `CTC ${direction} by ${Math.abs(value)}%`;
    return `CTC ${direction} by ${formatRupees(Math.abs(value))} a year`;
};

// Shorter form for the confirm question: "by 10%", "by ₹50,000 a year".
export const describeRuleAmount = (rule: RevisionRule) => {
    if (rule.type === 'PF_CEILING') return "by the employer's extra PF";
    const value = Math.abs(rule.value ?? 0);
    return rule.type === 'PERCENT' ? `by ${value}%` : `by ${formatRupees(value)} a year`;
};

// Whether an existing revision is dated on or after the chosen effective date (by day) —
// such an employee can't take another revision from that date (Undo only unwinds the latest).
export const isRevisedOnOrAfter = (latestRevisionFrom: string | null | undefined, effectiveDate: dayjs.Dayjs | null) =>
    !!latestRevisionFrom && !!effectiveDate && !dayjs(latestRevisionFrom).isBefore(effectiveDate, 'day');

export const pluralize = (count: number, singular: string, plural = `${singular}s`) =>
    `${count} ${count === 1 ? singular : plural}`;

// Input limits for the Revise CTC amount fields. A cut can't take a CTC to zero, so the
// lowest percentage is -99; amounts stop at 10 digits (₹999 crore) to catch slips of the key.
export const PERCENT_MIN = -99;
export const PERCENT_MAX = 100;
export const AMOUNT_MAX = 9_999_999_999;

export interface NumericTextRules {
    decimals: number;
    allowNegative: boolean;
    min?: number;
    max?: number;
}

// Whether the text a field would hold after a keystroke or paste is allowed: digits only
// (Indian grouping commas ignored), an optional leading minus and decimal point where the
// field takes them, and within min/max. Half-typed text ("-", "12.") is let through.
export const isAllowedNumericText = (text: string, rules: NumericTextRules) => {
    const clean = text.replace(/,/g, '');
    if (clean === '') return true;
    const sign = rules.allowNegative ? '-?' : '';
    const fraction = rules.decimals > 0 ? `(\\.\\d{0,${rules.decimals}})?` : '';
    if (!new RegExp(`^${sign}\\d*${fraction}$`).test(clean)) return false;
    if (!/\d/.test(clean)) return true;
    const n = Number(clean);
    if (Number.isNaN(n)) return false;
    if (rules.max != null && n > rules.max) return false;
    if (rules.min != null && n < rules.min) return false;
    return true;
};
