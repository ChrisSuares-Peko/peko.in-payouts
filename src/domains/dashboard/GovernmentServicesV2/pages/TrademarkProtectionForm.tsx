import { useEffect, useRef, useState } from 'react';

import { Button, Col, Flex, Row, Skeleton, Typography } from 'antd';

import { paths } from '@src/routes/paths';

import { lookupObjectionApplicationApi } from '../apis/objection';
import ServicePricingPanel from '../components/ServicePricingPanel';
import TrademarkProtectionBusinessStep from '../components/trademarkProtection/TrademarkProtectionBusinessStep';
import TrademarkProtectionSubscriptionStep from '../components/trademarkProtection/TrademarkProtectionSubscriptionStep';
import useGovtServicePayment from '../hooks/useGovtServicePayment';
import useServiceDetailActions from '../hooks/useServiceDetailActions';
import useServiceDetailData from '../hooks/useServiceDetailData';

const { Title, Text } = Typography;

// Trademark Protection (Service ID 560) is a subscription, not a registration — Create Order
// (doc §19) is its only activation step, so everything this needs (picking the business, then the
// subscription's own fields) is collected on one page before payment, rather than the usual
// ServiceDetail.tsx profile-then-pay / filing-form-after-pay split every other catalog service
// uses. ServiceDetail.tsx redirects here as soon as it resolves this service.
const TrademarkProtectionForm = () => {
    const {
        userId,
        role,
        dispatch,
        navigate,
        selectedService,
        isFetching,
        resumeExisting,
        hasCheckedDraft,
        isVendorCatalogService,
        profileValues,
        setProfileValues,
        fieldErrors,
        setFieldErrors,
        verifiedPan,
        setVerifiedPan,
        isPanPrefilled,
        setIsPanPrefilled,
        isSubscriptionService,
        eligibleBusinesses,
        isLoadingEligibleBusinesses,
        selectedBusinessId,
        selectedBusinessBid,
        onSelectEligibleBusiness,
        subscriptionFields,
        onSubscriptionFieldChange,
    } = useServiceDetailData();

    const {
        variants,
        selectedVariantId,
        setSelectedVariantId,
        selectedVariant,
        govFee,
        pekoFee,
        totalAmount,
        isPricingLoading,
        proceedToPayment,
        startVendorCheckout,
        isProceeding,
    } = useGovtServicePayment({ selectedService });

    const { isApplying, handleContinue } = useServiceDetailActions({
        userId,
        role,
        dispatch,
        // Guarded by the !selectedService check below at the point this is actually called.
        selectedService: selectedService!,
        isVendorCatalogService,
        profileValues,
        setProfileValues,
        setFieldErrors,
        verifiedPan,
        setVerifiedPan,
        isPanPrefilled,
        setIsPanPrefilled,
        totalAmount,
        proceedToPayment,
        startVendorCheckout,
        isSubscriptionService,
        selectedBusinessId,
        selectedBusinessBid,
        subscriptionFields,
    });

    // Application Number is the driver field for Brand/Class, same pattern as Trademark
    // Objection's own Application Details step (lookupObjectionApplicationApi is a generic vendor
    // trademark-info lookup by application number despite its objection-specific name/route).
    const [isLookingUp, setIsLookingUp] = useState(false);
    const [lookupError, setLookupError] = useState<string | null>(null);
    const lookupTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const runLookup = async (applicationNumber: string) => {
        setIsLookingUp(true);
        const result = await lookupObjectionApplicationApi(userId, role, applicationNumber);
        setIsLookingUp(false);
        if (!result) {
            setLookupError('No application found for this application number.');
            onSubscriptionFieldChange('brand', '');
            onSubscriptionFieldChange('trademarkClass', '');
            return;
        }
        setLookupError(null);
        onSubscriptionFieldChange('brand', result.tm_info.tm_applied_for ?? '');
        onSubscriptionFieldChange(
            'trademarkClass',
            result.tm_info.class ? `Class ${result.tm_info.class}` : ''
        );
    };

    const handleSubscriptionFieldChange = (
        field: keyof typeof subscriptionFields,
        value: string
    ) => {
        onSubscriptionFieldChange(field, value);
        if (field !== 'applicationNumber') return;

        if (lookupTimeout.current) clearTimeout(lookupTimeout.current);
        // Cleared immediately (not just once the debounced lookup below resolves) — otherwise a
        // fast edit can leave a stale fetched brand/class mismatched against the new number.
        setLookupError(null);
        onSubscriptionFieldChange('brand', '');
        onSubscriptionFieldChange('trademarkClass', '');
        if (!value.trim()) return;
        lookupTimeout.current = setTimeout(() => runLookup(value), 500);
    };

    // Direct-URL guard — this page only makes sense for Trademark Protection; every other
    // service's "Apply Now" lands on ServiceDetail.tsx instead.
    useEffect(() => {
        if (selectedService && !isSubscriptionService) {
            navigate(
                `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${selectedService.id}`,
                { replace: true }
            );
        }
    }, [selectedService, isSubscriptionService, navigate]);

    if (
        isFetching ||
        (resumeExisting && !hasCheckedDraft) ||
        (selectedService && !isSubscriptionService)
    ) {
        return <Skeleton active paragraph={{ rows: 10 }} className="p-4" />;
    }

    if (!selectedService) {
        return null;
    }

    const selectedEligibleBusiness = eligibleBusinesses.find(
        b => String(b.application_id) === selectedBusinessId
    );

    const goToSubscriptionHistory = () => {
        navigate(
            `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${selectedService.id}/${paths.governmentServices.subscriptions}`,
            { state: { bid: selectedBusinessBid, businessName: selectedEligibleBusiness?.business_name } }
        );
    };

    return (
        <Flex vertical gap={24} className="p-4">
            <Flex justify="space-between" align="flex-start" gap={16}>
                <Flex vertical gap={4}>
                    <Title level={4} className="!mb-0">
                        {selectedService.name}
                    </Title>
                    <Text style={{ color: '#8C8C8C' }} className="text-base">
                        {selectedService.description}
                    </Text>
                </Flex>
                {selectedBusinessBid && (
                    <Button onClick={goToSubscriptionHistory}>View Subscription History</Button>
                )}
            </Flex>

            <Row gutter={[24, 24]}>
                <Col xs={24} lg={14}>
                    <Flex vertical gap={20}>
                        <TrademarkProtectionBusinessStep
                            eligibleBusinesses={eligibleBusinesses}
                            isLoadingEligibleBusinesses={isLoadingEligibleBusinesses}
                            selectedBusinessId={selectedBusinessId}
                            onSelectBusiness={onSelectEligibleBusiness}
                            profileValues={profileValues}
                            error={fieldErrors.selectedBusinessId}
                        />
                        <TrademarkProtectionSubscriptionStep
                            fields={subscriptionFields}
                            onFieldChange={handleSubscriptionFieldChange}
                            fieldErrors={fieldErrors}
                            isLookingUp={isLookingUp}
                            lookupError={lookupError}
                        />
                    </Flex>
                </Col>

                <Col xs={24} lg={10}>
                    <ServicePricingPanel
                        variants={variants}
                        selectedVariantId={selectedVariantId}
                        onSelectVariant={setSelectedVariantId}
                        selectedVariant={selectedVariant}
                        isPricingLoading={isPricingLoading}
                        pekoFee={pekoFee}
                        govFee={govFee}
                        totalAmount={totalAmount}
                        isApplying={isApplying}
                        isProceeding={isProceeding}
                        onContinue={handleContinue}
                    />
                </Col>
            </Row>
        </Flex>
    );
};

export default TrademarkProtectionForm;
