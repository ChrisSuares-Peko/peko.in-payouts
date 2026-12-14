import { CtrlPayKybStatus } from '../../types/ctrlPayKyb';

export const CTRLPAY_KYB_STATUS_META: Record<
    CtrlPayKybStatus,
    { color: string; bg: string; label: string; caption: string }
> = {
    IN_PROGRESS: {
        color: '#475569',
        bg: '#F2F4F7',
        label: 'In progress',
        caption: 'Not submitted yet',
    },
    SUBMITTED: {
        color: '#D97706',
        bg: '#FFFBEB',
        label: 'Submitted',
        caption: 'Under CTRLPay review',
    },
    APPROVED: { color: '#3AB75E', bg: '#ECFDF3', label: 'Approved', caption: 'KYB verified' },
    REJECTED: { color: '#DC2626', bg: '#FEF2F2', label: 'Rejected', caption: 'Needs attention' },
    BLOCKED: { color: '#991B1B', bg: '#FEE2E2', label: 'Blocked', caption: 'Locked by CTRLPay' },
};

export const CTRLPAY_KYB_STATUS_OPTIONS: { label: string; value: CtrlPayKybStatus }[] = (
    Object.keys(CTRLPAY_KYB_STATUS_META) as CtrlPayKybStatus[]
).map(value => ({ value, label: CTRLPAY_KYB_STATUS_META[value].label }));
