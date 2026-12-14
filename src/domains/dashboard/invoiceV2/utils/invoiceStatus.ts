// An overdue invoice that has received part of its payment is shown as
// "Overdue · Partial" so the partial payment is never hidden behind the overdue status.
export const isOverdueWithPartialPayment = (
    status?: string | null,
    amountPaid?: string | number | null
) => status === 'OVERDUE' && Number(amountPaid) > 0;

export const OVERDUE_PARTIAL_LABEL = 'Overdue · Partial';
