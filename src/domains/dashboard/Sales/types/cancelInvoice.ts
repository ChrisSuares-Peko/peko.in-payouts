export type CancelReason = 'DUPLICATE' | 'DATA_ENTRY_MISTAKE' | 'ORDER_CANCELLED' | 'OTHER';

export type CancelBlockerType =
    | 'PAYMENTS'
    | 'PAID'
    | 'CREDIT_NOTES'
    | 'IRN'
    | 'RECURRING'
    | 'REFUNDED';

export interface CancelBlocker {
    type: CancelBlockerType;
    message: string;
    count?: number;
    numbers?: string[];
}

export interface CancelCheckResult {
    canCancel: boolean;
    blockers: CancelBlocker[];
}

export interface CancelFormValues {
    reason: CancelReason | '';
    remark: string;
}
