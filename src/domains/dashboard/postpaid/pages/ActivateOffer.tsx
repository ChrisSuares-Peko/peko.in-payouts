import { useState } from 'react';

import { Button, Flex, Result, Skeleton, Typography } from 'antd';
import { Navigate, useNavigate } from 'react-router-dom';

import { PageHeader, SectionCard, StatusTag } from '@components/molecular/postpaidUi';

import AgreementCard from '../components/activate/AgreementCard';
import OfferCard from '../components/activate/OfferCard';
// import PaymentMethodChoice from '../components/activate/PaymentMethodChoice';
import StatusSteps from '../components/application/StatusSteps';
import Note from '../components/common/Note';
import PostpaidPage from '../components/common/PostpaidPage';
import useActivatePostpaid from '../hooks/useActivatePostpaid';
import useIsAccountOwner from '../hooks/useIsAccountOwner';
import usePostpaidOffer from '../hooks/usePostpaidOffer';
import { BillPaymentMethod } from '../types';
import { applicationPath } from '../utils/applicationMeta';
import { dashboardPath } from '../utils/walletMeta';

const ActivateOffer = () => {
    const navigate = useNavigate();
    const { offer, account, isLoading, loadFailed, refetch } = usePostpaidOffer();
    const { activate, isActivating } = useActivatePostpaid({
        onDone: () => navigate(dashboardPath()),
    });
    // Autopay is not offered for now: every account pays by bank transfer.
    // const [method, setMethod] = useState<BillPaymentMethod | null>(null);
    const method: BillPaymentMethod = 'bankTransfer';
    const [accepted, setAccepted] = useState(false);
    const owner = useIsAccountOwner();

    // useEffect(() => {
    //     if (offer && offer.paymentMethods.length === 1) setMethod(offer.paymentMethods[0]);
    // }, [offer]);

    if (isLoading) return <Skeleton active paragraph={{ rows: 8 }} />;
    if (loadFailed || !offer) {
        return (
            <Result
                status="info"
                title="There is no offer to activate yet"
                extra={
                    <Flex gap={8} justify="center">
                        <Button onClick={() => navigate(applicationPath())}>
                            Back to application
                        </Button>
                        <Button type="primary" onClick={refetch}>
                            Try again
                        </Button>
                    </Flex>
                }
            />
        );
    }
    if (account) return <Navigate to={dashboardPath()} replace />;

    return (
        <PostpaidPage width="narrow">
            <PageHeader
                title="Activate Peko Postpaid"
                tags={<StatusTag tone="success" label="Approved" />}
            />
            <SectionCard>
                <StatusSteps stage="agreement" />
            </SectionCard>
            <OfferCard offer={offer} />
            {/* <PaymentMethodChoice
                methods={offer.paymentMethods}
                paymentDays={offer.paymentDays}
                value={method}
                onChange={setMethod}
            /> */}
            <AgreementCard offer={offer} accepted={accepted} onChange={setAccepted} />
            {!offer.agreement.url && (
                <Note tone="warning" message="The agreement isn’t published yet">
                    <Typography.Text className="text-sm text-textBody">
                        You can activate Postpaid once the agreement is ready to read here.
                    </Typography.Text>
                </Note>
            )}
            {!owner && (
                <Note tone="warning" message="Only the account owner can activate Postpaid" />
            )}
            <Flex justify="space-between" align="center" gap={8} wrap>
                <Button size="large" onClick={() => navigate(applicationPath())}>
                    Back
                </Button>
                <Button
                    type="primary"
                    size="large"
                    disabled={!accepted || !owner || !offer.agreement.url}
                    loading={isActivating}
                    onClick={() => activate(offer.applicationId, method)}
                >
                    Sign and activate
                </Button>
            </Flex>
        </PostpaidPage>
    );
};

export default ActivateOffer;
