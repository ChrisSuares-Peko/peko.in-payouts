import { useEffect } from 'react';

import { Button, Flex, Result, Spin } from 'antd';

import PaymentLink from './PaymentLink';
import KybOnboarding from '../components/kybOnboarding/KybOnboarding';
import { useKybOnboarding } from '../hooks/useKybOnboarding';

const PaymentLinkLanding = () => {
    const kyb = useKybOnboarding();
    const { status, statusLoading, statusFailed, fetchStatus } = kyb;

    useEffect(() => {
        fetchStatus();
    }, [fetchStatus]);

    if (statusLoading) {
        return (
            <Flex justify="center" align="center" className="h-[70vh]">
                <Spin size="large" />
            </Flex>
        );
    }

    if (statusFailed || !status) {
        return (
            <Result
                status="warning"
                title="We could not load your payment links status"
                subTitle="Please try again in a moment."
                extra={
                    <Button
                        onClick={fetchStatus}
                        className="!h-10 !border-brandColor !px-6 !text-brandColor"
                    >
                        Try Again
                    </Button>
                }
            />
        );
    }

    if (status.status !== 'VERIFIED') {
        return <KybOnboarding status={status} kyb={kyb} />;
    }

    return <PaymentLink />;
};

export default PaymentLinkLanding;
