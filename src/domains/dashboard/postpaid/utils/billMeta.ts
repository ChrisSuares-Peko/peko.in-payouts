import dayjs, { Dayjs } from 'dayjs';

import { paths } from '@routes/paths';

import { StatusTone, formatDate } from './applicationMeta';
import { PostpaidBill } from '../types';

export const CURRENT_BILL = 'current';

export const billPath = (billMonth: string) =>
    `${paths.dashboard.postpaid}/${paths.postpaid.bill.replace(':billMonth', billMonth)}`;

export const currentBillPath = () => billPath(CURRENT_BILL);

export const billsPath = () => `${paths.dashboard.postpaid}/${paths.postpaid.bills}`;

export const transactionsPath = () => `${paths.dashboard.postpaid}/${paths.postpaid.transactions}`;

export const statementPath = (billMonth: string) =>
    `${paths.dashboard.postpaid}/${paths.postpaid.statement.replace(':billMonth', billMonth)}`;

type BillLike = Pick<PostpaidBill, 'status' | 'dueDate' | 'daysLate' | 'issued'>;

export const billStatusMeta = (
    bill: BillLike,
    today: Dayjs = dayjs()
): { tone: StatusTone; label: string } => {
    if (!bill.issued) return { tone: 'neutral', label: 'Not issued yet' };
    if (bill.status === 'paid') {
        return bill.daysLate && bill.daysLate > 0
            ? { tone: 'warning', label: 'Paid late' }
            : { tone: 'success', label: 'Paid' };
    }
    if (bill.status === 'overdue') return { tone: 'warning', label: 'Overdue' };
    if (bill.status === 'partiallyPaid') return { tone: 'warning', label: 'Partly paid' };
    const days = dayjs(bill.dueDate).startOf('day').diff(today.startOf('day'), 'day');
    if (days < 0) return { tone: 'warning', label: 'Past due' };
    if (days === 0) return { tone: 'warning', label: 'Due today' };
    return { tone: 'warning', label: `Due in ${days} ${days === 1 ? 'day' : 'days'}` };
};

export const periodLabel = (bill: Pick<PostpaidBill, 'periodStart' | 'periodEnd'>) =>
    `${formatDate(bill.periodStart)} to ${formatDate(bill.periodEnd)}`;

export const shortPeriodLabel = (bill: Pick<PostpaidBill, 'periodStart' | 'periodEnd'>) => {
    const start = dayjs(bill.periodStart);
    const end = dayjs(bill.periodEnd);
    if (start.isSame(end, 'month')) return `${start.format('D')}–${end.format('D MMM YYYY')}`;
    if (start.isSame(end, 'year')) return `${start.format('D MMM')} – ${end.format('D MMM YYYY')}`;
    return `${start.format('D MMM YYYY')} – ${end.format('D MMM YYYY')}`;
};

export const yearOptions = (fromIso: string, today: Dayjs = dayjs()) => {
    const first = Math.min(dayjs(fromIso).year() || today.year(), today.year());
    const years: { label: string; value: string }[] = [{ label: 'All years', value: '' }];
    for (let year = today.year(); year >= first; year -= 1) {
        years.push({ label: String(year), value: String(year) });
    }
    return years;
};
