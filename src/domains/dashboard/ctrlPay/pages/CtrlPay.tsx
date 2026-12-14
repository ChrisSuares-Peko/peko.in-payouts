import { useState } from 'react';

import { Button, Skeleton, Typography } from 'antd';

import CtrlPayBoundary from '../components/common/CtrlPayBoundary';
import OnboardingFlow from '../components/onboarding/OnboardingFlow';
import ReConsentModal from '../components/onboarding/ReConsentModal';
import WalletInviteScreen from '../components/onboarding/WalletInviteScreen';
import WalletWorkspace from '../components/WalletWorkspace';
import { useCtrlPayOnboarding } from '../hooks/useCtrlPayOnboarding';
import { canManageTeam, hasPendingWalletInvite, needsConsentCheck } from '../utils/onboarding';

const { Text } = Typography;

const CtrlPay = () => {
    const {
        status,
        screen,
        isLoading,
        isSaving,
        checkedAt,
        phoneOtpAttemptsLeft,
        reload,
        actions,
    } = useCtrlPayOnboarding();
    const [isRetrying, setIsRetrying] = useState(false);

    if (isLoading) {
        return (
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 py-4">
                <Skeleton active title paragraph={{ rows: 2 }} />
                <Skeleton active paragraph={{ rows: 6 }} />
            </div>
        );
    }

    if (!status || !screen) {
        const retry = async () => {
            setIsRetrying(true);
            await reload();
            setIsRetrying(false);
        };
        return (
            <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 py-12 text-center">
                <Text className="text-base font-medium text-textHeadings">
                    We could not load your CTRLPay wallet
                </Text>
                <Text className="text-sm text-textBody">Check your connection and try again.</Text>
                <Button type="primary" loading={isRetrying} onClick={retry} className="font-medium">
                    Try again
                </Button>
            </div>
        );
    }

    const renderContent = () => {
        if (screen === 'dashboard')
            return <WalletWorkspace canManageTeam={canManageTeam(status)} />;
        if (hasPendingWalletInvite(status)) {
            return (
                <CtrlPayBoundary key="walletInvite" onReset={reload}>
                    <WalletInviteScreen isSaving={isSaving} actions={actions} />
                </CtrlPayBoundary>
            );
        }
        return (
            <CtrlPayBoundary key={screen} onReset={reload}>
                <OnboardingFlow
                    status={status}
                    screen={screen}
                    isSaving={isSaving}
                    checkedAt={checkedAt}
                    phoneOtpAttemptsLeft={phoneOtpAttemptsLeft}
                    actions={actions}
                />
            </CtrlPayBoundary>
        );
    };

    return (
        <>
            {needsConsentCheck(status) && <ReConsentModal />}
            {renderContent()}
        </>
    );
};

export default CtrlPay;
