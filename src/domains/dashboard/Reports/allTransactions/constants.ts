import { filterOption } from '../types/index';

export const ALL_TRANSACTIONS_TAB_KEY = 'all-transactions';
export const ALL_TRANSACTIONS_TAB_SLUG = 'all-transactions';
export const ALL_TRANSACTIONS_ACCESS_LABEL = 'All Transactions';
export const ALL_TRANSACTIONS_PAGE_SIZE = 10;

export const SCOPE_OPTIONS: filterOption[] = [
    { value: 'all', label: 'All' },
    { value: 'service', label: 'Services' },
    { value: 'subscription', label: 'Subscriptions' },
];

export const SCOPE_VALUES = SCOPE_OPTIONS.map(option => option.value);
