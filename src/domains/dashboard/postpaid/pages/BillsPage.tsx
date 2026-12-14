import { PageHeader } from '@components/molecular/postpaidUi';

import WalletPage from '../components/common/WalletPage';
import BillsCard from '../components/home/BillsCard';
import { ordinal } from '../utils/landingData';

const BillsPage = () => (
    <WalletPage>
        {wallet => (
            <>
                <PageHeader
                    title="Bills and statements"
                    meta={`One bill a month, issued on the ${ordinal(wallet.billingDay)}. Open a bill to pay it or view its statement.`}
                />
                <BillsCard wallet={wallet} title="Monthly bills" />
            </>
        )}
    </WalletPage>
);

export default BillsPage;
