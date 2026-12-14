import dayjs, { Dayjs } from 'dayjs';

import { StatementQuery } from '../types';

export type StatementPreset = 'thisMonth' | 'lastMonth' | 'last30Days' | 'thisFinancialYear';

export const STATEMENT_PRESETS: { key: StatementPreset; label: string }[] = [
    { key: 'thisMonth', label: 'This month' },
    { key: 'lastMonth', label: 'Last month' },
    { key: 'last30Days', label: 'Last 30 days' },
    { key: 'thisFinancialYear', label: 'This financial year' },
];

const DATE_FORMAT = 'YYYY-MM-DD';

const toQuery = (from: Dayjs, to: Dayjs): StatementQuery => ({
    from: from.format(DATE_FORMAT),
    to: to.format(DATE_FORMAT),
});

const FINANCIAL_YEAR_START_MONTH = 3;

const PRESET_RANGES: Record<StatementPreset, (now: Dayjs) => StatementQuery> = {
    thisMonth: now => toQuery(now.startOf('month'), now),
    lastMonth: now => {
        const lastMonth = now.subtract(1, 'month');
        return toQuery(lastMonth.startOf('month'), lastMonth.endOf('month'));
    },
    last30Days: now => toQuery(now.subtract(29, 'day'), now),
    thisFinancialYear: now => {
        const startYear = now.month() >= FINANCIAL_YEAR_START_MONTH ? now.year() : now.year() - 1;
        return toQuery(dayjs(new Date(startYear, FINANCIAL_YEAR_START_MONTH, 1)), now);
    },
};

export const presetRange = (preset: StatementPreset, now: Dayjs = dayjs()): StatementQuery =>
    PRESET_RANGES[preset](now);

export const customRange = (from: Dayjs, to: Dayjs): StatementQuery => toQuery(from, to);
