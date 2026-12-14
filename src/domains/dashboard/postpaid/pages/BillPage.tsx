import { useState } from 'react';

import { ClockCircleOutlined } from '@ant-design/icons';
import { Button, Flex, Result, Skeleton, Typography } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';

import BillHeader from '../components/bill/BillHeader';
import BillPaymentCard from '../components/bill/BillPaymentCard';
import BillScheduleCard from '../components/bill/BillScheduleCard';
import BillSummary from '../components/bill/BillSummary';
import BillTransactions from '../components/bill/BillTransactions';
import PayBillModal from '../components/bill/PayBillModal';
import PaymentsHistoryCard from '../components/bill/PaymentsHistoryCard';
import VerificationNotice from '../components/bill/VerificationNotice';
import Note from '../components/common/Note';
import PostpaidPage from '../components/common/PostpaidPage';
// import useAutopaySetup from '../hooks/useAutopaySetup';
import useIsAccountOwner from '../hooks/useIsAccountOwner';
import usePostpaidBill from '../hooks/usePostpaidBill';
import useSubmitPayment from '../hooks/useSubmitPayment';
import { formatDate, formatMoney } from '../utils/applicationMeta';
import { CURRENT_BILL } from '../utils/billMeta';
import { amountToPay, creditLeftOver, otherBillsDue, remainingDue } from '../utils/paymentMeta';
import { dashboardPath, toPaise } from '../utils/walletMeta';

const BillPage = () => {
    const { billMonth = CURRENT_BILL } = useParams<{ billMonth: string }>();
    const navigate = useNavigate();
    const { bill, isLoading, loadFailed, refetch } = usePostpaidBill(billMonth);
    const { submit, isSubmitting } = useSubmitPayment({ onDone: refetch });
    // const { startMandate, isBusy } = useAutopaySetup({ onChanged: refetch });
    const [paying, setPaying] = useState<'bill' | 'advance' | null>(null);
    const owner = useIsAccountOwner();

    if (isLoading) return <Skeleton active paragraph={{ rows: 10 }} />;
    if (loadFailed || !bill) {
        return (
            <Result
                status="warning"
                title="We couldn’t load this bill"
                extra={
                    <Flex gap={8} justify="center">
                        <Button onClick={() => navigate(dashboardPath())}>
                            Back to Peko Postpaid
                        </Button>
                        <Button type="primary" onClick={refetch}>
                            Try again
                        </Button>
                    </Flex>
                }
            />
        );
    }

    const remaining = remainingDue(bill);
    const payable = toPaise(remaining) > 0;
    const covered = !payable && toPaise(amountToPay(bill)) > 0;
    const settled = !payable && !covered;
    const otherBills = otherBillsDue(bill);
    const leftOver = creditLeftOver(bill);
    const payLabel =
        toPaise(bill.pendingAmount) > 0
            ? `Pay remaining ${formatMoney(remaining)}`
            : `Pay ${formatMoney(amountToPay(bill))} now`;
    // const needsMandate = bill.autopayEnabled && !bill.autopayCard;

    return (
        <PostpaidPage>
            <BillHeader bill={bill} />
            <VerificationNotice bill={bill} />
            {!bill.issued && (
                <Note message="This bill is not issued yet">
                    <Typography.Text className="text-sm text-textBody">
                        It is issued on {formatDate(bill.issueDate)} with everything you spend until{' '}
                        {formatDate(bill.periodEnd)}. Pay early any time to free up credit.
                    </Typography.Text>
                </Note>
            )}
            <BillSummary bill={bill} />
            <BillScheduleCard bill={bill} />
            <BillTransactions transactions={bill.transactions} total={bill.totalAmount} />
            <BillPaymentCard
                bill={bill}
                actions={
                    <>
                        {/* {needsMandate && (
                            <Button size="large" loading={isBusy} onClick={startMandate}>
                                Set up autopay mandate
                            </Button>
                        )} */}
                        {covered && (
                            <Button size="large" disabled icon={<ClockCircleOutlined />}>
                                Payment under verification
                            </Button>
                        )}
                        {payable && !owner && (
                            <Typography.Text className="text-sm text-inkMuted">
                                Only the account owner can pay Postpaid bills.
                            </Typography.Text>
                        )}
                        {payable && owner && (
                            <Flex vertical align="end" gap={4}>
                                <Button
                                    type="primary"
                                    size="large"
                                    onClick={() => setPaying('bill')}
                                >
                                    {payLabel}
                                </Button>
                                {toPaise(otherBills) > 0 && (
                                    <Typography.Text className="text-xs text-inkMuted">
                                        Includes {formatMoney(otherBills)} from other unpaid bills.
                                    </Typography.Text>
                                )}
                            </Flex>
                        )}
                        {settled && owner && (
                            <Flex vertical align="end" gap={4}>
                                <Button
                                    type="link"
                                    className="!px-0"
                                    onClick={() => setPaying('advance')}
                                >
                                    Pay in advance
                                </Button>
                                {toPaise(leftOver) > 0 && (
                                    <Typography.Text className="text-xs text-inkMuted">
                                        {formatMoney(leftOver)} stays as credit for your next bill.
                                    </Typography.Text>
                                )}
                            </Flex>
                        )}
                    </>
                }
            />
            {(bill.issued || bill.payments.length > 0) && (
                <PaymentsHistoryCard
                    payments={bill.payments}
                    title={bill.issued ? undefined : 'Payments since the last bill'}
                />
            )}
            <PayBillModal
                open={paying !== null}
                mode={paying === 'advance' ? 'advance' : 'bill'}
                bill={bill}
                isBusy={isSubmitting}
                onCancel={() => setPaying(null)}
                onSubmit={submit}
            />
        </PostpaidPage>
    );
};

export default BillPage;
