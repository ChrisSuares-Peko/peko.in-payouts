import { PageHeader } from '@components/molecular/postpaidUi';

import WalletPage from '../components/common/WalletPage';
import TransactionsCard from '../components/home/TransactionsCard';

const TransactionsPage = () => (
    <WalletPage>
        {wallet => (
            <>
                <PageHeader
                    title="Postpaid transactions"
                    meta="Every purchase, refund and hold on your Postpaid limit, with the bill it belongs to."
                />
                <TransactionsCard wallet={wallet} />
            </>
        )}
    </WalletPage>
);

export default TransactionsPage;
