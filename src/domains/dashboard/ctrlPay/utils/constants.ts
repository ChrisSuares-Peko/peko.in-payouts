import { CtrlPayTab, PillTone, TransactionKind, TransactionStatus } from '../types';
import { MemberStatus, PolicyState } from '../types/team';

export const WALLET_CAP = 200000;

export const MAX_WHITELISTED_ACCOUNTS = 5;

export const TRANSACTIONS_PAGE_SIZE = 10;

export const TEAM_PAGE_SIZE = 10;

export const TEAM_TAB: CtrlPayTab = 'users';

export const CTRLPAY_TABS: { key: CtrlPayTab; label: string }[] = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'funds', label: 'Funds' },
    { key: TEAM_TAB, label: 'Users' },
    { key: 'transactions', label: 'Transactions' },
    { key: 'statements', label: 'Statements' },
    { key: 'settings', label: 'Settings' },
];

export const TRANSACTION_STATUSES: TransactionStatus[] = [
    'Completed',
    'Pending',
    'Initiated',
    'Failed',
];

export const TRANSACTION_KINDS: TransactionKind[] = ['Spend', 'Load'];

export const TRANSACTION_STATUS_TONE: Record<TransactionStatus, PillTone> = {
    Completed: 'success',
    Pending: 'warning',
    Initiated: 'info',
    Failed: 'danger',
};

export const MAX_EXPENSE_POLICIES = 20;

export const MAX_POLICY_AMOUNT = 9999999;

export const INVITE_EXPIRY_DAYS = [1, 2, 3, 4, 5, 6, 7];

export const DEFAULT_INVITE_EXPIRY_DAYS = 7;

export const MEMBER_STATUS_TONE: Record<MemberStatus, PillTone> = {
    Active: 'success',
    Blocked: 'danger',
    Invited: 'warning',
    Expired: 'neutral',
    'Device binding pending': 'info',
};

export const MEMBER_STATUS_HINT: Partial<Record<MemberStatus, string>> = {
    Invited: 'Invitation emailed. The user has not joined the wallet yet.',
    Expired: 'The invitation lapsed before the user joined. Withdraw it and invite them again.',
    'Device binding pending': 'Joined the wallet. They still have to bind their phone in the app.',
    Blocked: 'Cannot pay from the wallet until you unblock them.',
};

export const POLICY_STATE_TONE: Record<PolicyState, PillTone> = {
    Active: 'success',
    Inactive: 'neutral',
    Draft: 'warning',
};

export const FAILURE_REASONS: Record<string, string> = {
    U16: 'Risk threshold exceeded',
    U30: 'Debit failed at the bank',
    U69: 'Collect request expired',
    Z9: 'Insufficient funds',
    ZM: 'Incorrect UPI PIN',
    BT: 'Payee bank unavailable',
};

export const SUPPORT_CONTACT = {
    phone: '022 489 30373',
    phoneHref: 'tel:02248930373',
    email: 'reach@peko.one',
    whatsappHref: 'https://wa.me/+918899010222',
};

export const SUPPORT_TICKET_MODULE = 'CTRLPay';

export const VPA_PENDING_LABEL = 'Assigned once the wallet is bound to a phone';

export const CTRLPAY_SIGN_IN_REQUIRED_EVENT = 'ctrlpay:sign-in-required';

export const CTRLPAY_APP_LINKS = {
    playStore: 'https://play.google.com/store/apps/details?id=com.mswipe.mswipeppiwallet',
    appStore: 'https://apps.apple.com/us/app/ctrl-pay/id6756408670',
};

export const GENERIC_ERROR_MESSAGE =
    'Something went wrong. If the issue persists, please contact support at reach@peko.one';
