import { formattedTime, formattedTimetoText, formatToDDMMMYYYY } from '@utils/dateFormat';
import {
    formatNumberWithLocalString,
    formatNumberWithLocalStringWithoutDecimalPoint,
} from '@utils/priceFormat';

export const formatInr = (amount: number): string => `₹${formatNumberWithLocalString(amount)}`;

export const formatInrWhole = (amount: number): string =>
    `₹${formatNumberWithLocalStringWithoutDecimalPoint(amount)}`;

export const formatDate = (iso: string): string => formatToDDMMMYYYY(iso);

export const formatTime = (iso: string): string => formattedTime(new Date(iso));

export const formatLongDate = (iso: string): string => formattedTimetoText(new Date(iso));

export const maskAccountNumber = (accountNumber: string): string =>
    `•••• ${accountNumber.slice(-4)}`;

export const countLabel = (count: number, noun: string): string =>
    `${count} ${noun}${count === 1 ? '' : 's'}`;

export const sanitizeCsvCell = (value: string | number): string | number => {
    if (typeof value === 'number') return value;
    return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
};
