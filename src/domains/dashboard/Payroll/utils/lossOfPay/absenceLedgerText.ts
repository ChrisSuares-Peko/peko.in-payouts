import dayjs from 'dayjs';

import {
    AbsenceDayKind,
    AbsenceLedger,
    AbsenceLedgerDay,
} from '../../types/salaryProfileTypes/lossOfPayTypes';

const DAY_KIND_LABEL: Record<AbsenceDayKind, string> = {
    absent: 'Absent',
    late: 'Late',
    'half-day': 'Half day',
};

const formatDays = (days: number) => `${days} ${days > 1 ? 'days' : 'day'}`;

/** e.g. "Absent 1 · Late 2 (1 day) · Annual Leave 2 · Loss of Pay 0" */
export const absenceLedgerSummary = (ledger: AbsenceLedger) => {
    const parts: string[] = [];
    if (ledger.absentDays) parts.push(`Absent ${ledger.absentDays}`);
    if (ledger.lateDays)
        parts.push(`Late ${ledger.lateDays} (${formatDays(ledger.lateDays * 0.5)})`);
    if (ledger.halfDays)
        parts.push(`Half day ${ledger.halfDays} (${formatDays(ledger.halfDays * 0.5)})`);
    if (!parts.length) return 'No absent or late days';
    ledger.leave.forEach(leave => parts.push(`${leave.leaveType} ${leave.days}`));
    parts.push(`Loss of Pay ${ledger.lossOfPayDays}`);
    return parts.join(' · ');
};

/** e.g. "Tue, 03 Nov · Absent · Annual Leave 0.5, Loss of Pay 0.5" */
export const absenceLedgerDayLine = (day: AbsenceLedgerDay) => {
    const charged = day.allocations
        .map(
            allocation =>
                `${allocation.lossOfPay ? 'Loss of Pay' : allocation.leaveType} ${allocation.days}`
        )
        .join(', ');
    return `${dayjs(day.date).format('ddd, DD MMM')} · ${DAY_KIND_LABEL[day.kind]} · ${charged}`;
};
