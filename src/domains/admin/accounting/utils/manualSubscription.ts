const round2 = (value: number) => Math.round(value * 100) / 100;

export type SubscriptionAmounts = { taxable: number; gst: number; total: number };

export const amountsFromTotal = (total: number, ratePct: number): SubscriptionAmounts => {
    const taxable = round2(total / (1 + ratePct / 100));
    return { taxable, gst: round2(total - taxable), total: round2(total) };
};

export const amountsFromTaxable = (taxable: number, ratePct: number): SubscriptionAmounts => {
    const gst = round2((taxable * ratePct) / 100);
    return { taxable: round2(taxable), gst, total: round2(taxable + gst) };
};

export const moneyInput = (value: number | null | undefined) =>
    value === null || value === undefined || Number.isNaN(value) ? '' : value.toFixed(2);

export const numberOf = (value: string) => {
    const parsed = Number(value);
    return value.trim() === '' || Number.isNaN(parsed) ? null : parsed;
};

export const discountOf = (quotedTaxable: number, taxable: number | null) =>
    taxable === null ? null : round2(quotedTaxable - taxable);
