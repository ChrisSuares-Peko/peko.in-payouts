import { Typography } from 'antd';

import { BillDetail } from '../../types';
import { formatDateTime, formatMoney } from '../../utils/applicationMeta';
import { VERIFICATION_TIME, amountToPay, remainingDue } from '../../utils/paymentMeta';
import { toPaise } from '../../utils/walletMeta';
import Note from '../common/Note';

const outcomeOf = (bill: BillDetail, remaining: string) => {
    if (toPaise(remaining) > 0) return `${formatMoney(remaining)} stays due after that.`;
    if (toPaise(amountToPay(bill)) > 0) return 'The bill closes once it’s confirmed.';
    return 'It is added to your credit once it’s confirmed.';
};

const VerificationNotice = ({ bill }: { bill: BillDetail }) => {
    const pending = bill.payments.filter(payment => payment.status === 'initiated');
    if (!pending.length || toPaise(bill.amountDue) <= 0) return null;

    const latest = pending[0];
    const remaining = remainingDue(bill);
    const transfers =
        pending.length === 1
            ? `your transfer of ${formatMoney(latest.amount)}${latest.reference ? ` (UTR ${latest.reference})` : ''}, submitted ${formatDateTime(latest.createdAt)},`
            : `your ${pending.length} transfers totalling ${formatMoney(bill.pendingAmount)}`;
    const outcome = outcomeOf(bill, remaining);
    const delayed = pending.some(payment => payment.overSla);

    return (
        <Note
            message={
                delayed ? 'Verification is taking longer than usual' : 'Payment under verification'
            }
        >
            <Typography.Text className="text-sm text-textBody">
                We’re checking {transfers} against the bank credit.{' '}
                {delayed
                    ? 'This is taking longer than our usual one business day. We’re on it, and you don’t need to do anything.'
                    : `This usually takes ${VERIFICATION_TIME}.`}{' '}
                {outcome}
            </Typography.Text>
        </Note>
    );
};

export default VerificationNotice;
