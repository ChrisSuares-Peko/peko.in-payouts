import { Alert } from 'antd';

import { billMonthLabel, isFullPayment } from './statusMeta';
import { PostpaidPaymentDetail } from '../../../types/postpaid/payments';
import { corporateLabel } from '../../../utils/postpaid/corporate';
import { formatMoney } from '../../../utils/postpaid/money';

type PaymentEffectProps = {
    detail: PostpaidPaymentDetail;
    amount?: string | number;
};

export const paymentEffect = (
    detail: PostpaidPaymentDetail,
    amount?: string | number
): { type: 'success' | 'info'; message: string; description?: string } => {
    const { bill, account } = detail;
    const paid = amount === undefined || amount === '' ? Number(detail.amount) : Number(amount);
    if (!bill) {
        return {
            type: 'info',
            message: 'Paid early, before the bill was issued',
            description: 'Verifying lowers the amount used on the account right away.',
        };
    }
    const month = billMonthLabel(bill.billMonth, 'MMMM');
    if (!isFullPayment({ amount: paid }, bill)) {
        const remaining = Number(bill.amountDue) - paid;
        return {
            type: 'info',
            message: `Part payment of the ${month} bill`,
            description: `${formatMoney(remaining)} stays due after this transfer.`,
        };
    }
    const company = detail.corporateName || corporateLabel(detail.corporate, detail.corporateId);
    const unpauses =
        account?.status === 'frozen' &&
        account.frozenReason === 'overdue' &&
        bill.status === 'overdue' &&
        account.overdueBills <= 1;
    return {
        type: 'success',
        message: `Pays the ${month} bill in full`,
        description: unpauses
            ? `Verifying marks the bill paid and unpauses Postpaid for ${company}, because no other bill is overdue.`
            : 'Verifying marks the bill paid.',
    };
};

const PaymentEffect = ({ detail, amount }: PaymentEffectProps) => {
    const effect = paymentEffect(detail, amount);
    return (
        <Alert
            type={effect.type}
            showIcon
            className="rounded-xl"
            message={effect.message}
            description={effect.description}
        />
    );
};

export default PaymentEffect;
