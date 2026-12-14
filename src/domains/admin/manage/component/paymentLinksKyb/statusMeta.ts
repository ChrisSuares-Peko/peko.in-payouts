import { snakeCaseToSentenceCase } from '@utils/wordFormat';

interface StatusStyle {
    color: string;
    bg: string;
    caption: string;
}

const STATUS_STYLES: Record<string, StatusStyle> = {
    PENDING: { color: '#475569', bg: '#F2F4F7', caption: 'Still uploading documents' },
    SUBMITTED: { color: '#D97706', bg: '#FFFBEB', caption: 'Waiting for your review' },
    UNDER_REVIEW: { color: '#2563EB', bg: '#EFF6FF', caption: 'With the payment partner' },
    VERIFIED: { color: '#3AB75E', bg: '#ECFDF3', caption: 'Can create payment links' },
    REJECTED: { color: '#DC2626', bg: '#FEF2F2', caption: 'Waiting for the corporate' },
};

const FALLBACK_STYLE: StatusStyle = { color: '#475569', bg: '#F2F4F7', caption: '' };

export const kybStatusMeta = (status: string) => ({
    label: snakeCaseToSentenceCase(status),
    ...(STATUS_STYLES[status] ?? FALLBACK_STYLE),
});
