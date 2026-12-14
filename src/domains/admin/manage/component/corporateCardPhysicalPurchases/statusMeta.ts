import {
    PhysicalPurchaseRow,
    PhysicalPurchaseState,
    VendorCall,
} from '../../types/corporateCardPhysicalPurchases';

export const STATE_META: Record<PhysicalPurchaseState, { color: string; bg: string; label: string }> =
    {
        ALLOCATED: { color: '#3AB75E', bg: '#ECFDF3', label: 'Card allocated' },
        FAILED: { color: '#D92D20', bg: '#FEF3F2', label: 'Not allocated' },
        REFUND_INITIATED: { color: '#D97706', bg: '#FFFBEB', label: 'Refund in progress' },
        REFUND_FAILED: { color: '#D92D20', bg: '#FEF3F2', label: 'Refund failed' },
        REFUNDED: { color: '#475467', bg: '#F2F4F7', label: 'Refunded' },
        PAYMENT_PENDING: { color: '#475467', bg: '#F2F4F7', label: 'Payment pending' },
    };

export const STATE_OPTIONS: { label: string; value: PhysicalPurchaseState }[] = (
    Object.keys(STATE_META) as PhysicalPurchaseState[]
).map(value => ({ value, label: STATE_META[value].label }));

export const VENDOR_CALL_META: Record<VendorCall, { label: string; help: string }> = {
    NOT_MADE: {
        label: 'Issuer not called',
        help: 'The purchase failed before Pine Labs was contacted, so no card can exist. Safe to retry or refund.',
    },
    REJECTED: {
        label: 'Issuer refused',
        help: 'Pine Labs was called and refused the order. No card was produced, so a retry or refund is safe.',
    },
    UNKNOWN: {
        label: 'Issuer did not answer',
        help: 'The order reached Pine Labs but the answer never came back. A card may exist — reconcile the issuance before doing anything else.',
    },
    ACCEPTED: {
        label: 'Issuer accepted',
        help: 'Pine Labs accepted the order and a card exists.',
    },
};

// Reasons corporateCard reports, in the admin's language rather than the wire token.
export const FAILURE_LABELS: Record<string, string> = {
    NO_CREDS: 'Issuer credentials could not be resolved',
    NO_CARD_SCHEME: 'The corporate application carries no card scheme',
    NO_SOURCE_CARD: 'The purchase named no virtual card to make physical',
    SOURCE_UNUSABLE: 'The source virtual card is missing or has no issuer reference',
    SOURCE_NOT_ACTIVE: 'The source virtual card is not active',
    SOURCE_FROZEN: 'The source virtual card is frozen',
    NO_CARDHOLDER_NAME: 'The source card carries no cardholder name',
    NO_CARDHOLDER_MOBILE: 'The cardholder has no KYC mobile number on record',
    NO_SHIPPING_ADDRESS: 'No complete delivery address was recorded for this purchase',
    REQUEST_UNUSABLE: 'The linked card request does not match this purchase',
    KYC_INCOMPLETE: 'Cardholder KYC is not complete',
    NO_ALLOWANCE: 'No card allowance was available to claim',
    QUOTA: 'The corporate card quota is exhausted',
    PAYMENT_REQUIRED: 'The corporate has no paid allowance left',
    ENCRYPT: 'The issuer payload could not be encrypted',
    ISSUE_REFUSED: 'The issuer refused the card order',
    VENDOR_FAIL: 'The issuer could not be reached',
    CALLBACK_FAILED: 'Corporate Cards could not be reached',
    NOT_CONFIGURED: 'The purchase callback is not configured',
};

export const failureText = (row: PhysicalPurchaseRow) =>
    row.failureDetail || (row.failureReason ? FAILURE_LABELS[row.failureReason] : null) || null;
