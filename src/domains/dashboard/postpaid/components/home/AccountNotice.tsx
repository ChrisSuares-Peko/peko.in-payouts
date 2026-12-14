import { ReactNode } from 'react';

import { Typography } from 'antd';

import { PostpaidWallet } from '../../types';
import { formatDate, formatMoney } from '../../utils/applicationMeta';
import { VERIFICATION_TIME } from '../../utils/paymentMeta';
import { monthName } from '../../utils/walletMeta';
import Note from '../common/Note';

type AccountNoticeProps = {
    wallet: PostpaidWallet;
    payAction?: ReactNode;
    viewAction?: ReactNode;
};

const checkingLine = (wallet: PostpaidWallet) => {
    const pending = wallet.pendingPayments;
    const transfers = pending.count > 1 ? `${pending.count} transfers totalling` : 'transfer of';
    const timing = pending.overSla
        ? 'This is taking longer than our usual one business day. We’re on it.'
        : `This usually takes ${VERIFICATION_TIME}.`;
    return `We’re checking your ${transfers} ${formatMoney(pending.amount)} against the bank credit. ${timing}`;
};

const AccountNotice = ({ wallet, payAction, viewAction }: AccountNoticeProps) => {
    const verifying = wallet.pendingPayments.count > 0;
    if (wallet.status === 'frozen') {
        const bill = wallet.overdueBill;
        if (verifying) {
            return (
                <Note
                    tone="warning"
                    message="Postpaid is paused while we verify your payment"
                    action={viewAction}
                >
                    <Typography.Text className="text-sm text-textBody">
                        {checkingLine(wallet)} Postpaid resumes once{' '}
                        {bill ? `the ${monthName(bill.billMonth)} bill` : 'the overdue bill'} is
                        settled.
                    </Typography.Text>
                </Note>
            );
        }
        return (
            <Note tone="danger" message="Postpaid is paused" action={payAction}>
                <Typography.Text className="text-sm text-textBody">
                    {bill
                        ? `Your ${monthName(bill.billMonth)} bill of ${formatMoney(bill.totalAmount)} was due on ${formatDate(bill.dueDate)}. Pay it to use Postpaid again.`
                        : 'Pay the overdue bill to use Postpaid again.'}
                </Typography.Text>
            </Note>
        );
    }
    if (wallet.status === 'suspended' || wallet.status === 'closed') {
        return (
            <Note tone="warning" message="Peko Postpaid isn’t available on your account right now.">
                <Typography.Text className="text-sm text-textBody">
                    You can still see your bills and pay them.
                </Typography.Text>
            </Note>
        );
    }
    if (verifying) {
        return (
            <Note message="Payment under verification" action={viewAction}>
                <Typography.Text className="text-sm text-textBody">
                    {checkingLine(wallet)}
                </Typography.Text>
            </Note>
        );
    }
    return null;
};

export default AccountNotice;
