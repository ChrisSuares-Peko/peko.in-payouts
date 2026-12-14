import { formatNumberWithLocalStringWithoutDecimalPoint } from '@utils/priceFormat';

const COMPACT_UNITS = [
    { size: 1e7, suffix: ' Cr' },
    { size: 1e5, suffix: ' L' },
    { size: 1e3, suffix: 'K' },
];

const toOneDecimal = (value: number) => Math.round(value * 10 + 1e-9) / 10;

const withoutTrailingZero = (value: number) =>
    Number.isInteger(value) ? String(value) : value.toFixed(1);

// Short Indian-unit amounts used on the analytics cards and chart labels:
// ₹20.4 Cr, ₹50.7 L, ₹77K, ₹0.
export const formatCompactINR = (amount: number): string => {
    const value = amount || 0;
    const index = COMPACT_UNITS.findIndex(({ size }) => value >= size);
    if (index === -1) {
        const rupees = Math.round(value);
        return rupees >= 1e3 ? '₹1K' : `₹${rupees}`;
    }
    const { size, suffix } = COMPACT_UNITS[index];
    const scaled = toOneDecimal(value / size);
    const larger = COMPACT_UNITS[index - 1];
    if (larger && scaled * size >= larger.size) {
        return `₹${withoutTrailingZero(toOneDecimal(value / larger.size))}${larger.suffix}`;
    }
    return `₹${withoutTrailingZero(scaled)}${suffix}`;
};

// Full amount with Indian grouping, e.g. ₹50,67,703 — used in chart tooltips.
export const formatFullINR = (amount: number): string =>
    `₹${formatNumberWithLocalStringWithoutDecimalPoint(amount || 0)}`;

export const formatCount = (value: number): string => (value || 0).toLocaleString('en-IN');

// One decimal place (2 of 468 reads 0.4%). 0% and 100% only when the count really is none or all,
// so a small share never rounds away to 0% and a near-total never rounds up to 100%.
export const percentOf = (part: number, whole: number): number => {
    if (whole <= 0 || part <= 0) return 0;
    if (part >= whole) return 100;
    const rounded = Math.round((part / whole) * 1000) / 10;
    return Math.min(Math.max(rounded, 0.1), 99.9);
};
