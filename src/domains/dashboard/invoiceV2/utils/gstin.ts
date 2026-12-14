import { gstStateCodeOptions } from '@src/domains/dashboard/verificationSuite/utils/gstStateCodes';

const GSTIN_CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// GSTIN check digit (15th character): base-36 weighted sum of the first 14 characters
// with alternating weights 1, 2, folding each product into quotient + remainder.
export const isValidGstinChecksum = (gstin: string): boolean => {
    const value = gstin.toUpperCase();
    if (value.length !== 15) return false;
    let sum = 0;
    for (let i = 0; i < 14; i += 1) {
        const code = GSTIN_CHARSET.indexOf(value[i]);
        if (code < 0) return false;
        const product = code * (i % 2 === 0 ? 1 : 2);
        sum += Math.floor(product / 36) + (product % 36);
    }
    const check = GSTIN_CHARSET[(36 - (sum % 36)) % 36];
    return check === value[14];
};

const normaliseState = (name: string) =>
    name
        .toLowerCase()
        .replace(/&/g, 'and')
        .replace(/\(new\)/g, '')
        .replace(/[^a-z]/g, '');

// GST state codes a state name can map to (Andhra Pradesh has an old and a new code).
export const getGstStateCodes = (stateName?: string | null): string[] => {
    if (!stateName) return [];
    const target = normaliseState(stateName);
    return gstStateCodeOptions.filter(o => normaliseState(o.label) === target).map(o => o.value);
};

// True when the GSTIN's first two digits belong to the selected state, or when the state
// can't be mapped (unknown name) — we only flag a definite mismatch.
export const gstinMatchesState = (gstin: string, stateName?: string | null): boolean => {
    const codes = getGstStateCodes(stateName);
    if (!codes.length) return true;
    return codes.includes(gstin.slice(0, 2));
};
