import dayjs from 'dayjs';

import palette from '@src/whitelabel/palette';

import { DailySpendPoint } from './types';
import { DashboardDailyPoint } from '../api/user/dashboardApi';

export const CATEGORY_COLORS = palette.chart;

export const categoryColor = (index: number): string =>
    CATEGORY_COLORS[index % CATEGORY_COLORS.length];

export const utilisationColor = (percent: number): string => {
    if (percent >= 90) return palette.danger;
    if (percent >= 70) return palette.warning;
    return palette.success;
};

export const toDailyPoints = (points: DashboardDailyPoint[]): DailySpendPoint[] =>
    points.map(p => ({ label: dayjs(p.date).format('D MMM'), value: p.amount }));
