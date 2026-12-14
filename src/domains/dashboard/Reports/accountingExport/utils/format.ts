import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

import { formattedDateOnly, formattedDateTime } from '@utils/dateFormat';
import { formatNumberWithLocalString } from '@utils/priceFormat';

dayjs.extend(relativeTime);

export const money = (amount: number | string | null | undefined) =>
    `₹ ${formatNumberWithLocalString(Number(amount ?? 0))}`;

export const dateTime = (value: string | null | undefined) =>
    value ? formattedDateTime(new Date(value)) : '—';

export const dateOnly = (value: string | null | undefined) =>
    value ? formattedDateOnly(new Date(value)) : '—';

export const fromNow = (value: string | null | undefined) =>
    value ? dayjs(value).fromNow() : 'never';

export const rateLabel = (rate: number | null | undefined) =>
    rate === null || rate === undefined ? 'None' : `${Number(rate)}%`;
