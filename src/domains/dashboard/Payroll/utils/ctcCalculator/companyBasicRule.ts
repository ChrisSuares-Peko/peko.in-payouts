import { CompanyBasicRule } from './types';

// A Basic Salary rule (a template, or a form's values) as a percentage on its basis or a
// fixed amount.
export const toCompanyBasicRule = (rule: {
    calculationType?: string;
    calculationBasis?: string;
    amountPercentage?: string | number;
}): CompanyBasicRule => {
    const amountPercentage = Number(rule.amountPercentage) || 0;
    if (rule.calculationType !== 'PERCENTAGE') {
        return { calculationType: 'FIXED', amountPercentage };
    }
    return {
        calculationType: 'PERCENTAGE',
        calculationBasis: rule.calculationBasis === 'CTC' ? 'CTC' : 'GROSS_SALARY',
        amountPercentage,
    };
};

export const sameCompanyBasicRule = (a: CompanyBasicRule, b: CompanyBasicRule) =>
    a.calculationType === b.calculationType &&
    (a.calculationType === 'FIXED' || a.calculationBasis === b.calculationBasis) &&
    Math.round(a.amountPercentage * 100) === Math.round(b.amountPercentage * 100);

// "50% of CTC", "50% of Gross" or "a fixed ₹25,000" — same wording as the backend.
export const describeCompanyBasicRule = (rule: CompanyBasicRule) => {
    const amount = rule.amountPercentage.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    if (rule.calculationType === 'FIXED') return `a fixed ₹${amount}`;
    return `${amount}% of ${rule.calculationBasis === 'CTC' ? 'CTC' : 'Gross'}`;
};

// The company's Basic Salary rule from the org's global Salary Components (as fetched for
// Add Employee / New Hire). null when the org has no Basic Salary template.
export const findCompanyBasicRule = (components: any[] = []): CompanyBasicRule | null => {
    const basic = (components || []).find(
        component => component.componentName === 'Basic Salary' && component.status !== 'INACTIVE'
    );
    return basic ? toCompanyBasicRule(basic) : null;
};

// Fixed text for the company basis — never a choice outside HR Settings.
export const companyBasisLabel = (rule: CompanyBasicRule) => {
    if (rule.calculationType === 'FIXED') return 'Company amount';
    return rule.calculationBasis === 'CTC' ? 'Percentage of CTC' : 'Percentage of Gross';
};

export const companyBasisSuffix = (rule: CompanyBasicRule) =>
    rule.calculationBasis === 'CTC' ? '% of CTC' : '% of Gross';
