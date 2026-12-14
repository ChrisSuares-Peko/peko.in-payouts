import { BillPaymentMethod } from '../../types/postpaid/settings';

export const joinNatural = (items: string[]) => {
    if (items.length <= 1) return items.join('');
    return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
};

export const formatRetryDays = (days?: (number | string)[]) =>
    days && days.length
        ? `${joinNatural(days.map(String))} day${days.length === 1 && Number(days[0]) === 1 ? '' : 's'} later`
        : 'None';

export const ordinal = (value: number) => {
    const rest = value % 100;
    if (rest >= 11 && rest <= 13) return `${value}th`;
    const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[value % 10] ?? 'th';
    return `${value}${suffix}`;
};

export const SHORT_METHOD_LABELS: Record<BillPaymentMethod, string> = {
    autopay: 'Autopay',
    bankTransfer: 'Bank transfer',
};

export const DEFAULT_BILL_METHODS: BillPaymentMethod[] = ['autopay', 'bankTransfer'];

export const methodsText = (methods?: (BillPaymentMethod | string)[] | null) =>
    methods && methods.length
        ? joinNatural(
              methods.map((method, index) => {
                  const label = SHORT_METHOD_LABELS[method as BillPaymentMethod] ?? method;
                  return index ? label.toLowerCase() : label;
              })
          )
        : 'None';

export const daysText = (value?: number | string | null) =>
    value === undefined || value === null || value === ''
        ? '–'
        : `${value} day${Number(value) === 1 ? '' : 's'}`;
