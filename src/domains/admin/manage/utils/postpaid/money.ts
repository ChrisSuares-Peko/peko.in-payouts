import { formatNumberWithLocalString } from '@utils/priceFormat';

export type MoneyInput = number | string | null | undefined;

export const EMPTY_MONEY = '–';

export const formatMoney = (value: MoneyInput) =>
    value === null || value === undefined || value === ''
        ? EMPTY_MONEY
        : `₹ ${formatNumberWithLocalString(value)}`;

export const formatCredit = (value: MoneyInput) => {
    const money = formatMoney(value);
    return money === EMPTY_MONEY ? money : `− ${money}`;
};

const isBlank = (value: unknown) => value === null || value === undefined || value === '';

export const limitDifference = (from: unknown, to: unknown) => {
    if (isBlank(from) || isBlank(to)) return EMPTY_MONEY;
    const before = Number(from);
    const after = Number(to);
    if (!Number.isFinite(before) || !Number.isFinite(after)) return EMPTY_MONEY;
    const delta = after - before;
    const sign = delta >= 0 ? '+' : '−';
    const amount = formatMoney(Math.abs(delta));
    if (!before) return `${sign} ${amount}`;
    const pct = Math.round((Math.abs(delta) / before) * 100);
    return `${sign} ${amount} (${pct}% ${delta >= 0 ? 'more' : 'less'})`;
};
