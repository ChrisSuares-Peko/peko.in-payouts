// One name space for a company's earnings and deductions (HR Settings > Salary Components).
// Mirrors the backend's utils/componentNameRules.js — keep both in sync. The form refuses a
// clash before calling the API; the API refuses it again for any other caller.
//
// A new or renamed company component is refused when its name:
//   1. already exists in either list (any case, spaces and punctuation ignored);
//   2. is a known short/long form of a component in either list (HRA ↔ House Rent Allowance,
//      DA ↔ Dearness Allowance, Basic / Basic Pay ↔ Basic Salary).
// Statutory names (EPF, PF, ESI, PT, TDS …) are refused by statutoryDeductionNames.ts.

export interface ExistingComponentName {
    id?: string;
    name: string;
}

// "Income Tax (TDS)" → "income tax tds", " house  rent allowance " → "house rent allowance".
export const normalizeComponentName = (name?: string | null) =>
    String(name || '')
        .toLowerCase()
        .replace(/[.'’]/g, '')
        .split(/[^a-z0-9]+/)
        .filter(Boolean)
        .join(' ');

const ALIAS_GROUPS = [
    ['House Rent Allowance', 'HRA'],
    ['Dearness Allowance', 'DA'],
    ['Basic Salary', 'Basic', 'Basic Pay'],
].map(names => names.map(normalizeComponentName));

const KIND_LABEL = { earning: 'an earning', deduction: 'a deduction' } as const;

// The refusal message for a company component name, or null when the name is free.
// The row being edited (selfId) never clashes with itself, and keeping the name a row
// already has (originalName) is never checked.
export const companyComponentNameError = ({
    name,
    originalName,
    selfId,
    earnings,
    deductions,
}: {
    name?: string | null;
    originalName?: string | null;
    selfId?: string;
    earnings: ExistingComponentName[];
    deductions: ExistingComponentName[];
}): string | null => {
    const typed = String(name || '').trim();
    const normalized = normalizeComponentName(typed);
    if (!normalized) return null;
    // Same rule as the API: only an unchanged name (case and surrounding spaces aside) skips.
    if (originalName && typed.toLowerCase() === String(originalName).trim().toLowerCase()) {
        return null;
    }

    const existing = [
        ...earnings.map(c => ({ ...c, kind: 'earning' as const })),
        ...deductions.map(c => ({ ...c, kind: 'deduction' as const })),
    ].filter(c => (!selfId || c.id !== selfId) && normalizeComponentName(c.name));

    const same = existing.find(c => normalizeComponentName(c.name) === normalized);
    if (same) return `${same.name} is already ${KIND_LABEL[same.kind]}. Choose a different name.`;

    const group = ALIAS_GROUPS.find(g => g.includes(normalized));
    if (group) {
        const alias = existing.find(c => group.includes(normalizeComponentName(c.name)));
        if (alias) return `${typed} is the same as ${alias.name}, which already exists.`;
    }
    return null;
};
