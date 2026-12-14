import type { PillTone } from '../components/common/StatusPill';
import { EntryKind } from '../types';

export interface EntryKindMeta {
    label: string;
    tone: PillTone;
    description: string;
}

export const ENTRY_KINDS: Record<EntryKind, EntryKindMeta> = {
    SERVICE: {
        label: 'Transaction',
        tone: 'info',
        description: 'Service amount paid to the vendor, posted as a Zoho Books expense',
    },
    PLATFORM_FEE: {
        label: 'Platform fee',
        tone: 'accent',
        description: 'Peko platform fee, posted as a Zoho Books expense',
    },
    CASHBACK: {
        label: 'Cashback',
        tone: 'success',
        description: 'Cashback credited by Peko, posted as other income into the bank account',
    },
    SERVICE_REFUND: {
        label: 'Refund',
        tone: 'warning',
        description:
            'Refund of the service amount, posted as an expense refund of the original expense',
    },
    PLATFORM_FEE_REFUND: {
        label: 'Fee refund',
        tone: 'warning',
        description:
            'Refund of the platform fee, posted as an expense refund of the original expense',
    },
    CASHBACK_REVERSAL: {
        label: 'Cashback reversal',
        tone: 'danger',
        description:
            'Cashback taken back on refund. Listed for your records; Zoho Books has no matching banking entry',
    },
    CARD_SPEND: {
        label: 'Card spend',
        tone: 'info',
        description:
            'Corporate card spend at the merchant, posted as a Zoho Books expense paid through the card account',
    },
    CARD_REFUND: {
        label: 'Card refund',
        tone: 'warning',
        description:
            'Refund to the corporate card, posted as an expense refund of the original card spend',
    },
};

export const kindMeta = (kind: EntryKind): EntryKindMeta =>
    ENTRY_KINDS[kind] ?? { label: kind, tone: 'neutral', description: '' };

export const awaitingOriginal = (row: {
    exportable: boolean;
    dependsOn: { status: string | null } | null;
    record: { status: string } | null;
}) =>
    row.exportable && !row.record && Boolean(row.dependsOn) && row.dependsOn?.status !== 'EXPORTED';
