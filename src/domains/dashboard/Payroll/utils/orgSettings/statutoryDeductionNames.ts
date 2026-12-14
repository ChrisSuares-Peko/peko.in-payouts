import { useEffect } from 'react';

import { useFormikContext } from 'formik';

// Names that read as a statutory item payroll already computes (EPF, ESI, Professional Tax,
// LWF, Income Tax). A deduction with such a name deducts the same thing a second time, so
// it can't be added or renamed-to. Mirrors the backend's utils/statutoryDeductionNames.js
// (which refuses the same names server-side) — keep both in sync.
//
// Whole word, any case, punctuation ignored: dots/apostrophes are dropped ("P.F." → "pf"),
// any other non-alphanumeric splits words ("Part-time" → "part time"). "IT" on its own is
// deliberately not Income Tax ("IT Equipment Recovery" is a normal deduction).

export type StatutoryItemKey = 'tds' | 'epf' | 'esi' | 'professionalTax' | 'laborWelfareFund';

interface StatutoryNameRule {
    key: StatutoryItemKey;
    label: string;
    words: string[];
    phrases: string[];
    startsWith?: string;
    message: string;
}

const SWITCH_HINT =
    "It is already listed under Deductions; use its Edit to switch it on or off for the company, or the employee's Statutory Components tab for one person.";

export const STATUTORY_NAME_RULES: StatutoryNameRule[] = [
    {
        key: 'tds',
        label: 'Income Tax (TDS)',
        words: ['tds'],
        phrases: ['income tax', 'tax deducted'],
        message:
            'Income Tax (TDS) is calculated by payroll for each employee from their salary and tax regime. It is already listed under Deductions and cannot be added again.',
    },
    {
        key: 'epf',
        label: 'EPF',
        words: ['pf', 'epf', 'vpf', 'provident'],
        phrases: [],
        message: `EPF is calculated by payroll at 12% of PF wages (Basic + every earning that counts as PF wages) up to the wage ceiling. ${SWITCH_HINT}`,
    },
    {
        key: 'esi',
        label: 'ESI',
        words: ['esi', 'esic'],
        phrases: ['state insurance'],
        message: `ESI is calculated by payroll at 0.75% of gross for employees within the ₹21,000 ceiling. ${SWITCH_HINT}`,
    },
    {
        key: 'professionalTax',
        label: 'Professional Tax',
        words: [],
        phrases: ['professional tax', 'profession tax'],
        startsWith: 'pt',
        message: `Professional Tax is calculated by payroll from the employee's work state. ${SWITCH_HINT}`,
    },
    {
        key: 'laborWelfareFund',
        label: 'LWF',
        words: ['lwf'],
        phrases: ['labour welfare', 'labor welfare'],
        message: `LWF is calculated by payroll from the employee's work state and the scheduled month. ${SWITCH_HINT}`,
    },
];

const toWords = (name?: string | null) =>
    String(name || '')
        .toLowerCase()
        .replace(/[.'’]/g, '')
        .split(/[^a-z0-9]+/)
        .filter(Boolean);

export const matchStatutoryDeductionName = (name?: string | null): StatutoryNameRule | null => {
    const words = toWords(name);
    if (!words.length) return null;
    const padded = ` ${words.join(' ')} `;
    return (
        STATUTORY_NAME_RULES.find(
            rule =>
                rule.words.some(w => words.includes(w)) ||
                rule.phrases.some(p => padded.includes(` ${p} `)) ||
                (!!rule.startsWith && words[0] === rule.startsWith)
        ) || null
    );
};

// The system's own statutory rows (the PF row behind EPF, an employee's Professional Tax
// amount) — they ARE the statutory item, not an extra deduction, so they never get the
// "matches a statutory item" warning.
const SYSTEM_STATUTORY_ROW_NAMES = ['Provident Fund (PF)', 'Professional Tax'];
export const isSystemStatutoryRowName = (name?: string | null) =>
    SYSTEM_STATUTORY_ROW_NAMES.includes(String(name || '').trim());

// Warning for a deduction that already carries a statutory name (added before names were
// refused). Null when the row is fine.
export const statutoryNameWarning = (name?: string | null): string | null => {
    if (isSystemStatutoryRowName(name)) return null;
    const rule = matchStatutoryDeductionName(name);
    if (!rule) return null;
    return `This name matches ${rule.label}, which payroll already computes for every employee. This row deducts extra from pay on top of it. Delete it unless it is a different company deduction, and rename it if so.`;
};

const sameName = (a?: string | null, b?: string | null) =>
    String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

// Validation message for the Deduction Name field, or null. Keeping the name a row already
// has (an existing row added before this rule) is allowed — only adding or renaming-to is not.
export const statutoryNameError = (name?: string | null, originalName?: string | null): string | null => {
    if (originalName && sameName(name, originalName)) return null;
    return matchStatutoryDeductionName(name)?.message ?? null;
};

// Same check for a company earning's Component Name — a statutory item can't be an earning.
// Mirrors the backend's utils/componentNameRules.js message.
export const statutoryEarningNameError = (
    name?: string | null,
    originalName?: string | null
): string | null => {
    if (originalName && sameName(name, originalName)) return null;
    const rule = matchStatutoryDeductionName(name);
    return rule
        ? `${rule.label} is a statutory deduction and can't be added as an earning. It is already listed under Deductions.`
        : null;
};

// Formik shows a field's error only once it's touched (on blur), and the deduction drawer
// doesn't validate on change. Mark the name touched (and validate) as soon as it reads as a
// statutory item, so the message appears under the field while typing — and keep
// re-validating on every keystroke once touched, so it also clears when the name is fixed.
export const useShowStatutoryNameErrorWhileTyping = (originalName?: string | null) => {
    const { values, touched, setFieldTouched, validateField } = useFormikContext<any>();
    const name = values?.deductionName;
    const hasError = !!statutoryNameError(name, originalName);
    const isTouched = !!touched?.deductionName;
    useEffect(() => {
        if (hasError && !isTouched) {
            setFieldTouched('deductionName', true, true);
        } else if (isTouched) {
            validateField('deductionName');
        }
    }, [name, hasError, isTouched, setFieldTouched, validateField]);
};
