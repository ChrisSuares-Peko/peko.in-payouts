import {
    AffectedPeriod,
    StatutoryDeductionKey,
    StatutoryDeductionsStatus,
    StatutoryDeductionSwitchKey,
} from '../../types/complianceSettings/complianceSettingsType';

// Built-in statutory rows listed first in HR Settings > Salary Components > Deductions, in
// this order. They are computed by payroll, not deductions HR created: no Delete on any of
// them, and Income Tax has no Edit because it applies whenever tax is due.
export interface StatutoryDeductionRow {
    id: string;
    isStatutory: true;
    statutoryKey: StatutoryDeductionKey;
    deductionName: string;
    // Short name used in the confirmation and toast ("Switch off ESI for every employee?").
    label: string;
    calculationType: 'STATUTORY';
    ruleText: string;
    status: 'ACTIVE' | 'INACTIVE';
    editable: boolean;
}

const ROW_DEFS: { key: StatutoryDeductionKey; deductionName: string; label: string; editable: boolean }[] = [
    { key: 'epf', deductionName: 'EPF', label: 'EPF', editable: true },
    { key: 'esi', deductionName: 'ESI', label: 'ESI', editable: true },
    { key: 'professionalTax', deductionName: 'Professional Tax', label: 'Professional Tax', editable: true },
    { key: 'laborWelfareFund', deductionName: 'Labour Welfare Fund', label: 'LWF', editable: true },
    { key: 'tds', deductionName: 'Income Tax (TDS)', label: 'Income Tax (TDS)', editable: false },
];

const ruleTextFor = (key: StatutoryDeductionKey, status: StatutoryDeductionsStatus) => {
    switch (key) {
        case 'epf':
            // Named after every earning ticked "Counts as PF wages" — "12% of Basic + DA + HRA".
            return `12% of ${status.pfWagesBase || 'Basic'}, capped at ₹3,000`;
        case 'esi':
            return '0.75% of Gross, up to ₹21,000';
        case 'professionalTax':
        case 'laborWelfareFund':
            return 'By work state';
        default:
            return 'Per employee, from salary and tax regime';
    }
};

export const buildStatutoryDeductionRows = (status?: StatutoryDeductionsStatus): StatutoryDeductionRow[] => {
    if (!status) return [];
    return ROW_DEFS.map(def => ({
        id: `statutory-${def.key}`,
        isStatutory: true,
        statutoryKey: def.key,
        deductionName: def.deductionName,
        label: def.label,
        calculationType: 'STATUTORY',
        ruleText: ruleTextFor(def.key, status),
        status: status.items[def.key]?.isApplicable === false ? 'INACTIVE' : 'ACTIVE',
        editable: def.editable,
    }));
};

const MONTH_NAMES = [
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

// What the item is called in a salary — EPF shows as PF on the payslip.
const SALARY_ITEM_NAME: Record<string, string> = { EPF: 'PF' };

const joinWithAnd = (items: string[]) =>
    items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

// "Months that change: November 2026 (partly paid — only its unpaid salaries), December
// 2026 and every later month." Names months only, never employees.
export const affectedMonthsText = (periods?: AffectedPeriod[]) => {
    if (!periods || periods.length === 0) return 'Months that change: every month not yet paid.';
    const names = periods.map(
        p =>
            `${MONTH_NAMES[p.month - 1]} ${p.year}${p.partiallyPaid ? ' (partly paid — only its unpaid salaries)' : ''}`
    );
    return `Months that change: ${joinWithAnd([...names, 'every later month'])}.`;
};

// Confirmation for a company switch (EPF, ESI, Professional Tax, LWF), on and off alike. A
// flip applies to every salary not marked as Paid; salaries already paid never change.
export const statusChangeConfirmation = (label: string, switchingOn: boolean, periods?: AffectedPeriod[]) => {
    const item = SALARY_ITEM_NAME[label] || label;
    return switchingOn
        ? {
              title: `Turn ${label} on for this establishment?`,
              description: `${item} is added to every salary not marked as Paid. Salaries already paid do not change. ${affectedMonthsText(periods)}`,
          }
        : {
              title: `Turn ${label} off for this establishment?`,
              description: `${item} is removed from every salary not marked as Paid. Salaries already paid keep their ${item}. ${affectedMonthsText(periods)}`,
          };
};

export const isSwitchKey = (key: StatutoryDeductionKey): key is StatutoryDeductionSwitchKey => key !== 'tds';
