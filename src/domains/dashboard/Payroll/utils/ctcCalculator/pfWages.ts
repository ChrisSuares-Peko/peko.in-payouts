import { CtcEarningComponent } from './types';

// "Counts as PF wages" (HR Settings > Salary Components > Earnings).
//
// PF wages = Basic Salary + every active earning the company has ticked as counting toward
// PF wages. Employee and employer PF are worked out on PF wages (under the wage ceiling)
// instead of Basic alone. ESI, the Labour Code 50% wage test, gratuity and the HRA tax
// exemption are NOT affected. Basic always counts; the Balancing component never does.
//
// Mirrors the backend's services/pfWages.js — keep both in sync.

const BASIC_SALARY_NAME = 'Basic Salary';

const isBasicSalaryName = (name?: string) => (name || '').trim() === BASIC_SALARY_NAME;

// A new earning with one of these names starts ticked on Add Earning (HR can untick it).
const DEARNESS_ALLOWANCE_NAMES = ['da', 'dearness', 'dearness allowance'];
export const isDearnessAllowanceName = (name?: string) =>
    DEARNESS_ALLOWANCE_NAMES.includes((name || '').trim().toLowerCase());

// Short names used in the PF rule text.
export const pfWagesShortName = (name?: string) => {
    if (isBasicSalaryName(name)) return 'Basic';
    if (isDearnessAllowanceName(name)) return 'DA';
    if ((name || '').trim().toLowerCase() === 'house rent allowance') return 'HRA';
    return (name || '').trim();
};

// "Basic + DA + HRA" — what PF is worked out on, from a list of earnings each tagged with
// countsAsPfWages (an employee's resolved earnings, or the org's mapped components).
export const pfWagesLabelFromEarnings = (
    earnings: Pick<CtcEarningComponent, 'componentName' | 'calculationType' | 'isPartOfGross' | 'countsAsPfWages'>[] = []
) => {
    const ticked = (earnings || [])
        .filter(
            e =>
                e &&
                e.countsAsPfWages === true &&
                !isBasicSalaryName(e.componentName) &&
                e.calculationType !== 'BALANCING' &&
                e.isPartOfGross !== false
        )
        .map(e => pfWagesShortName(e.componentName));
    return ['Basic', ...ticked].join(' + ');
};

// Wages for the Labour Code 50% test: Basic + Dearness Allowance — whatever is ticked as
// PF wages. A PF-wages-ticked HRA never counts here. Mirrors the backend's labourCodeWages.
export const labourCodeWages = (
    earnings: Pick<CtcEarningComponent, 'componentName' | 'calculatedAmount' | 'isPartOfGross'>[] | undefined,
    basicSalary: number
) =>
    (Number(basicSalary) || 0) +
    (earnings || [])
        .filter(e => e && isDearnessAllowanceName(e.componentName) && e.isPartOfGross !== false)
        .reduce((sum, e) => sum + (Number(e.calculatedAmount) || 0), 0);

// "12% of Basic + DA + HRA, capped at ₹3,000" — no cap text when PF isn't capped.
export const pfRuleText = ({ base = 'Basic', percent = 12, cap }: { base?: string; percent?: number; cap?: number }) =>
    cap
        ? `${percent}% of ${base}, capped at ₹${Math.round(cap).toLocaleString('en-IN')}`
        : `${percent}% of ${base}`;

// Whether an org earning (as stored on the global template) counts toward PF wages.
export const earningCountsAsPfWages = (component: {
    componentName?: string;
    calculationType?: string;
    countsAsPfWages?: boolean;
}) => {
    if (isBasicSalaryName(component.componentName)) return true;
    if (component.calculationType === 'BALANCING') return false;
    return component.countsAsPfWages === true;
};

// PF wages from a resolved earnings list. Basic comes from `basicSalary`; every other
// earning flagged countsAsPfWages adds its calculatedAmount. Earnings outside Gross and the
// Balancing component never count.
export const resolvePfWages = (
    earnings: Pick<
        CtcEarningComponent,
        'componentName' | 'calculationType' | 'calculatedAmount' | 'isPartOfGross' | 'countsAsPfWages'
    >[],
    basicSalary: number
) => {
    const extra = (earnings || [])
        .filter(
            e =>
                e &&
                e.countsAsPfWages === true &&
                !isBasicSalaryName(e.componentName) &&
                e.calculationType !== 'BALANCING' &&
                e.isPartOfGross !== false
        )
        .reduce((sum, e) => sum + (Number(e.calculatedAmount) || 0), 0);
    return Math.round(((Number(basicSalary) || 0) + extra) * 100) / 100;
};
