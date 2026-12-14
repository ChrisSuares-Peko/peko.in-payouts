import { formatNumberWithLocalString } from '@utils/priceFormat';

import { salaryTdsSection } from '../tds/tdsSchedule';

// Why a payroll row's TDS is ₹0, so a ₹0 in the TDS column isn't read as "TDS missing".
// Read from the tax estimate payroll stored on the salary record (salaryInformation
// .taxInformation, see buildSalaryInformation in the payroll service). Null when TDS isn't ₹0.
export const tdsZeroReason = (salaryInformation?: any): string | null => {
    if (!salaryInformation) {
        return 'Not yet calculated — TDS is worked out when payroll is processed for this month.';
    }
    if (Number(salaryInformation.tdsAmount || 0) > 0) return null;

    const tax = salaryInformation.taxInformation;
    if (!tax || (!Number(tax.grossAnnual || 0) && !Number(tax.taxableIncome || 0))) {
        return 'Not yet calculated — TDS is worked out when payroll is processed for this month.';
    }

    const taxable = Number(tax.taxableIncome || 0);
    const taxableText = `₹ ${formatNumberWithLocalString(Math.round(taxable))}`;
    const regime = tax.regime === 'old' ? 'old' : 'new';
    // "Nil under Section 392 (earlier 192)" from Tax Year 2026-27, "Section 192" before.
    const nil = `Nil under ${salaryTdsSection(tax.fy)}`;

    if (taxable <= 0) {
        return `${nil} — the standard deduction and exemptions cover the whole estimated annual income.`;
    }
    if (Number(tax.taxBeforeRebate || 0) <= 0) {
        return `${nil} — estimated annual taxable income of ${taxableText} is below the basic exemption limit of the ${regime} tax regime.`;
    }
    if (Number(tax.totalTax || 0) <= 0) {
        return `${nil}, within the rebate — estimated annual taxable income of ${taxableText} is covered by the Section 87A rebate, so no tax is due.`;
    }
    return `${nil} this month — the year's estimated tax is already covered by TDS deducted in earlier months.`;
};
