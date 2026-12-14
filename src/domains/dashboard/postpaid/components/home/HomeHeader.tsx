import { ReactNode } from 'react';

import { PageHeader, StatusTag } from '@components/molecular/postpaidUi';

import { PostpaidWallet } from '../../types';
import { PAYMENT_METHOD_SHORT, WALLET_STATUS_META } from '../../utils/walletMeta';

type HomeHeaderProps = {
    wallet: PostpaidWallet;
    actions?: ReactNode;
};

const HomeHeader = ({ wallet, actions }: HomeHeaderProps) => {
    const meta = WALLET_STATUS_META[wallet.status];
    return (
        <PageHeader
            title="Peko Postpaid"
            tags={
                <>
                    <StatusTag tone={meta.tone} label={meta.label} />
                    <StatusTag
                        tone="neutral"
                        // label={wallet.autopayEnabled ? 'Autopay on' : PAYMENT_METHOD_SHORT.bankTransfer}
                        label={PAYMENT_METHOD_SHORT.bankTransfer}
                    />
                </>
            }
            actions={actions}
        />
    );
};

export default HomeHeader;
