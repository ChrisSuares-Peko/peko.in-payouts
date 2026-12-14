// import { useState } from 'react';

import { Button, Result, Skeleton } from 'antd';
import { Navigate, useNavigate } from 'react-router-dom';

import { paths } from '@src/routes/paths';

// import ManageAutopayModal from '../components/bill/ManageAutopayModal';
import PostpaidPage from '../components/common/PostpaidPage';
import AccountNotice from '../components/home/AccountNotice';
import BillsCard from '../components/home/BillsCard';
import CurrentMonthCard from '../components/home/CurrentMonthCard';
import HomeHeader from '../components/home/HomeHeader';
import StatCards from '../components/home/StatCards';
import TransactionsCard from '../components/home/TransactionsCard';
// import useAutopaySetup from '../hooks/useAutopaySetup';
import useIsAccountOwner from '../hooks/useIsAccountOwner';
import usePostpaidWallet from '../hooks/usePostpaidWallet';
import {
    CURRENT_BILL,
    billPath,
    billsPath,
    currentBillPath,
    transactionsPath,
} from '../utils/billMeta';

const PostpaidDashboard = () => {
    const navigate = useNavigate();
    const { wallet, isLoading, loadFailed, refetch } = usePostpaidWallet();
    const owner = useIsAccountOwner();
    // const { setAutopay, startMandate, isBusy } = useAutopaySetup({ onChanged: refetch });
    // const [managing, setManaging] = useState(false);

    if (isLoading) return <Skeleton active paragraph={{ rows: 10 }} />;
    if (loadFailed) {
        return (
            <Result
                status="warning"
                title="We couldn’t load your Postpaid balance"
                extra={
                    <Button type="primary" onClick={refetch}>
                        Try again
                    </Button>
                }
            />
        );
    }
    if (!wallet) return <Navigate to={paths.dashboard.postpaid} replace />;

    const overdue = wallet.overdueBill;
    const pending = wallet.pendingPayments;

    return (
        <PostpaidPage width="wide">
            <HomeHeader
                wallet={wallet}
                actions={
                    <>
                        {/* <Button onClick={() => setManaging(true)}>Manage autopay</Button> */}
                        {owner && (
                            <Button
                                type="primary"
                                ghost
                                onClick={() => navigate(currentBillPath())}
                            >
                                Pay early
                            </Button>
                        )}
                    </>
                }
            />
            <AccountNotice
                wallet={wallet}
                payAction={
                    overdue && owner ? (
                        <Button
                            size="small"
                            danger
                            onClick={() => navigate(billPath(overdue.billMonth))}
                        >
                            Pay bill
                        </Button>
                    ) : undefined
                }
                viewAction={
                    pending.count > 0 ? (
                        <Button
                            size="small"
                            onClick={() => navigate(billPath(pending.billMonth ?? CURRENT_BILL))}
                        >
                            View payment
                        </Button>
                    ) : undefined
                }
            />
            <StatCards wallet={wallet} />
            <CurrentMonthCard
                wallet={wallet}
                actions={
                    <Button type="primary" size="large" onClick={() => navigate(currentBillPath())}>
                        View bill
                    </Button>
                }
            />
            <TransactionsCard wallet={wallet} viewAllPath={transactionsPath()} />
            <BillsCard wallet={wallet} viewAllPath={billsPath()} />
            {/* <ManageAutopayModal
                open={managing}
                autopayEnabled={wallet.autopayEnabled}
                autopayCard={wallet.autopayCard}
                allowedMethods={['autopay', 'bankTransfer']}
                isBusy={isBusy}
                onCancel={() => setManaging(false)}
                onToggle={setAutopay}
                onStartMandate={startMandate}
            /> */}
        </PostpaidPage>
    );
};

export default PostpaidDashboard;
