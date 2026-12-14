import { useState } from 'react';

import { Button, Card, Typography } from 'antd';

import ConfirmActionModal from '@domains/dashboard/corporateCards/components/common/ConfirmActionModal';

import { CtrlPayOnboarding } from '../../hooks/useCtrlPayOnboarding';
import IssuedByMswipe from '../common/IssuedByMswipe';

const { Title, Text } = Typography;

interface WalletInviteScreenProps {
    isSaving: boolean;
    actions: Pick<CtrlPayOnboarding['actions'], 'acceptWalletInvite' | 'declineWalletInvite'>;
}

const WalletInviteScreen = ({ isSaving, actions }: WalletInviteScreenProps) => {
    const [isConfirmingJoin, setIsConfirmingJoin] = useState(false);

    const join = async () => {
        const joined = await actions.acceptWalletInvite();
        if (joined) setIsConfirmingJoin(false);
    };

    return (
        <div className="flex flex-col gap-4 pb-4 xl:pb-8">
            <IssuedByMswipe align="end" />
            <Card className="mx-auto w-full max-w-xl rounded-2xl border-borderCard">
                <div className="flex flex-col gap-4">
                    <Title level={4} className="!mb-0 !text-textHeadings">
                        You have been invited to another CTRLPay wallet
                    </Title>
                    <Text className="text-sm text-textBody">
                        A company has invited the CTRLPay account you signed in with to pay from its
                        wallet as a member. While that invitation is open, CTRLPay holds back your
                        own business wallet.
                    </Text>
                    <Text className="text-sm text-textBody">
                        Decline it to carry on with your own wallet, or join that company&apos;s
                        wallet instead. Joining ends your own application, and you then pay within
                        the limits that company sets.
                    </Text>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Button
                            onClick={() => setIsConfirmingJoin(true)}
                            disabled={isSaving}
                            className="font-medium"
                        >
                            Join that wallet
                        </Button>
                        <Button
                            type="primary"
                            loading={isSaving && !isConfirmingJoin}
                            disabled={isSaving}
                            onClick={actions.declineWalletInvite}
                            className="font-medium"
                        >
                            Decline and continue
                        </Button>
                    </div>
                </div>
            </Card>
            <ConfirmActionModal
                open={isConfirmingJoin}
                title="Join the other wallet?"
                description="Your own business application ends here. You pay from that company's wallet within its limits, after binding your phone in the CTRLPay app."
                confirmLabel="Join wallet"
                danger
                loading={isSaving}
                onCancel={() => setIsConfirmingJoin(false)}
                onConfirm={join}
            />
        </div>
    );
};

export default WalletInviteScreen;
