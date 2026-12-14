import { CancelReason } from '../types/cancelInvoice';

// One reason list for invoices and credit notes — mirrors the backend validateCancelDocument.
export const CANCEL_REASON_OPTIONS: { label: string; value: CancelReason }[] = [
    { label: 'Duplicate', value: 'DUPLICATE' },
    { label: 'Data entry mistake', value: 'DATA_ENTRY_MISTAKE' },
    { label: 'Order cancelled', value: 'ORDER_CANCELLED' },
    { label: 'Other', value: 'OTHER' },
];

export const CANCEL_REASON_LABELS: Record<string, string> = Object.fromEntries(
    CANCEL_REASON_OPTIONS.map(option => [option.value, option.label])
);

export const CANCEL_REMARK_MAX_LENGTH = 255;
