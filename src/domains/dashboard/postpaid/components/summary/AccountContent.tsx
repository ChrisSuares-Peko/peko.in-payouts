import { Typography } from 'antd';
import dayjs from 'dayjs';

import SummaryActions, { SummaryAction } from './SummaryActions';
import SummaryHead from './SummaryHead';
import { BillPanel, MonthLine, ServiceChips } from './SummaryPieces';
import UsageBlock, { NearNote } from './UsageBlock';
import { PostpaidSummaryAccount, PostpaidSummaryBill } from '../../types';
import { formatDate, formatMoney } from '../../utils/applicationMeta';
import { billPath, billStatusMeta, currentBillPath, transactionsPath } from '../../utils/billMeta';
import { cardLabel, paymentStatusMeta } from '../../utils/paymentMeta';
import { activeVariant, isPastDue, manualLine, usage } from '../../utils/summaryMeta';
import { WALLET_STATUS_META, dashboardPath, monthName } from '../../utils/walletMeta';

type AccountContentProps = {
    account: PostpaidSummaryAccount;
    go: (path: string) => () => void;
    pay: (bill: PostpaidSummaryBill) => () => void;
};

const Line = ({ children }: { children: string }) => (
    <Typography.Text className="text-[13px] leading-[21px] text-inkSoft">
        {children}
    </Typography.Text>
);

const billTagOf = (account: PostpaidSummaryAccount, bill: PostpaidSummaryBill) =>
    account.pendingPayment
        ? paymentStatusMeta({ method: 'bankTransfer', status: 'initiated' })
        : billStatusMeta({
              status: bill.status,
              dueDate: bill.dueDate,
              daysLate: null,
              issued: true,
          });

const billLineOf = (
    account: PostpaidSummaryAccount,
    bill: PostpaidSummaryBill,
    variant: string
) => {
    if (account.pendingPayment) {
        const { amount, createdAt } = account.pendingPayment;
        return `We got your bank transfer of ${formatMoney(amount)} on ${formatDate(createdAt)}. The bill closes once our team verifies it.`;
    }
    if (variant === 'dueAutopay')
        return `Autopay charges ${cardLabel(account.mandate)} on ${formatDate(bill.dueDate)}.`;
    return manualLine(account);
};

const AccountContent = ({ account, go, pay }: AccountContentProps) => {
    const variant = activeVariant(account, dayjs());
    const { near, pctLabel } = usage(account);
    const bill = account.dueBill;
    const meta = WALLET_STATUS_META.active;
    const viewBill: SummaryAction | null = bill
        ? { label: 'View bill', onClick: go(billPath(bill.billMonth)) }
        : null;
    const viewTransactions: SummaryAction = {
        label: 'View transactions',
        onClick: go(transactionsPath()),
    };

    let actions = null;
    if (variant === 'pending' && viewBill) {
        actions = <SummaryActions main={viewBill} />;
    } else if (near && bill && viewBill) {
        const label = isPastDue(account) ? 'Pay now' : 'Pay early';
        actions = (
            <SummaryActions pair={[{ label, kind: 'primary', onClick: pay(bill) }, viewBill]} />
        );
    } else if (near) {
        actions = (
            <SummaryActions
                pair={[
                    { label: 'Pay early', kind: 'primary', onClick: go(currentBillPath()) },
                    viewTransactions,
                ]}
            />
        );
    } else if (variant === 'noBill') {
        actions = (
            <SummaryActions
                pair={[viewTransactions, { label: 'Pay early', onClick: go(currentBillPath()) }]}
            />
        );
    } else if (variant === 'dueAutopay' && bill && viewBill) {
        actions = (
            <SummaryActions
                pair={[
                    { ...viewBill, kind: 'outlined' },
                    { label: 'Pay early', onClick: pay(bill) },
                ]}
            />
        );
    } else if (variant === 'dueManual' && bill && viewBill) {
        actions = (
            <SummaryActions
                main={{
                    label: `Pay ${formatMoney(bill.amountDue)}`,
                    kind: 'primary',
                    large: true,
                    onClick: pay(bill),
                }}
                link={viewBill}
            />
        );
    }

    const month = account.currentMonth;
    return (
        <>
            <SummaryHead tone={meta.tone} label={meta.label} onOpen={go(dashboardPath())} />
            <UsageBlock account={account} />
            {near && <NearNote pctLabel={pctLabel} />}
            {bill && (
                <BillPanel
                    bill={bill}
                    tag={billTagOf(account, bill)}
                    line={billLineOf(account, bill, variant)}
                />
            )}
            {!near && variant !== 'ready' && <MonthLine month={month} />}
            {variant === 'noBill' && (
                <Line>{`Your ${monthName(month.billMonth)} bill is issued on ${formatDate(month.issueDate)} and due on ${formatDate(month.dueDate)}.`}</Line>
            )}
            {variant === 'noBill' && account.pendingPayment && (
                <Line>{`We got your bank transfer of ${formatMoney(account.pendingPayment.amount)} on ${formatDate(account.pendingPayment.createdAt)}. It is added to your credit once our team verifies it.`}</Line>
            )}
            {variant === 'ready' && (
                <>
                    <Typography.Text className="text-inkSoft">
                        {`Pay with Peko Postpaid at checkout. Your first bill is issued on ${formatDate(month.issueDate)}.`}
                    </Typography.Text>
                    <ServiceChips services={account.eligibleServices} />
                </>
            )}
            {actions}
        </>
    );
};

export default AccountContent;
