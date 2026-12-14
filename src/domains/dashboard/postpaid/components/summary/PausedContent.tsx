import { paths } from '@src/routes/paths';

import SummaryActions from './SummaryActions';
import SummaryHead from './SummaryHead';
import { NoticePanel } from './SummaryPieces';
import { PostpaidSummaryAccount, PostpaidSummaryBill } from '../../types';
import { formatDate, formatMoney } from '../../utils/applicationMeta';
import { billPath, billsPath } from '../../utils/billMeta';
import { WALLET_STATUS_META, dashboardPath, monthName } from '../../utils/walletMeta';

type PausedContentProps = {
    account: PostpaidSummaryAccount;
    go: (path: string) => () => void;
    pay: (bill: PostpaidSummaryBill) => () => void;
};

const TITLE = 'Postpaid is paused';

const PausedContent = ({ account, go, pay }: PausedContentProps) => {
    const meta = WALLET_STATUS_META.frozen;
    const head = <SummaryHead tone={meta.tone} label={meta.label} onOpen={go(dashboardPath())} />;
    const bill = account.frozenReason === 'overdue' ? account.dueBill : null;

    if (bill && account.pendingPayment) {
        const { amount, createdAt } = account.pendingPayment;
        return (
            <>
                {head}
                <NoticePanel tone="warning" title={TITLE}>
                    {`We got your bank transfer of ${formatMoney(amount)} on ${formatDate(createdAt)}. Postpaid resumes once our team verifies it.`}
                </NoticePanel>
                <SummaryActions
                    main={{ label: 'View bill', onClick: go(billPath(bill.billMonth)) }}
                />
            </>
        );
    }

    if (bill) {
        return (
            <>
                {head}
                <NoticePanel tone="error" title={TITLE}>
                    {`Your ${monthName(bill.billMonth)} bill of ${formatMoney(bill.amountDue)} was due on ${formatDate(bill.dueDate)}. Pay it to use Postpaid again.`}
                </NoticePanel>
                <SummaryActions
                    main={{
                        label: `Pay ${formatMoney(bill.amountDue)}`,
                        kind: 'primary',
                        large: true,
                        onClick: pay(bill),
                    }}
                    link={{ label: 'View bill', onClick: go(billPath(bill.billMonth)) }}
                />
            </>
        );
    }

    return (
        <>
            {head}
            <NoticePanel tone="warning" title={TITLE}>
                Our team has paused Postpaid on your account. You can still view and pay your bills.
            </NoticePanel>
            <SummaryActions
                pair={[
                    { label: 'Contact support', onClick: go(paths.dashboard.needHelp) },
                    { label: 'View bills', onClick: go(billsPath()) },
                ]}
            />
        </>
    );
};

export default PausedContent;
