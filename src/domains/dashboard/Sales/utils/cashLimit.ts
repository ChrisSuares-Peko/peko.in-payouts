// Income Tax Act Sec 269ST: receiving Rs 2,00,000 or more in cash for a single bill is not
// allowed (the receiver is liable to a penalty equal to the amount). Applies to INR amounts.
export const CASH_LIMIT_INR = 200000;

export const CASH_LIMIT_MESSAGE =
    'Cash of ₹2,00,000 or more for one invoice is not allowed (Sec 269ST). Use bank transfer, cheque or UPI.';

export const exceedsCashLimit = (
    method?: string | null,
    amount?: string | number | null,
    currency?: string | null
): boolean =>
    (method ?? '').toUpperCase() === 'CASH' &&
    (!currency || currency.toUpperCase() === 'INR') &&
    Number(amount) >= CASH_LIMIT_INR;
