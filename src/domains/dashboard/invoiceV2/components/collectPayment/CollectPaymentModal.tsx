import React, { useState } from 'react';

import { Flex, Modal, Typography } from 'antd';

import CollectPaymentOptions from './CollectPaymentOptions';
import PaymentReceived from './PaymentReceived';
import RecordManually from './RecordManually';
import UpiCollect from './UpiCollect';
import {
    COLLECT_PAYMENT_STEP_META,
    COLLECT_PAYMENT_SUCCESS_STEPS,
} from '../../constants/collectPayment';
import { CollectPaymentStep, SendPaymentLinkFormValues } from '../../types/CollectPayment';
import { InvoiceRow } from '../../types/invoice';
import { PaymentLinkActivation } from '../../types/onboarding';
import { formatCurrencyAmount } from '../../utils/helperFunctions';
import OnboardingRequiredModal from '../onboarding/OnboardingRequiredModal';
import LeftHeader from '../shared/LeftHeader';
import PaymentLinkCreated from '../shared/PaymentLinkCreated';
import SendPaymentLink from '../shared/SendPaymentLink';

type Props = {
    open: boolean;
    onClose: () => void;
    invoice: InvoiceRow | null;
    step: CollectPaymentStep;
    onStepChange: (step: CollectPaymentStep) => void;
    onPaymentSuccess?: () => void;
    resolveOnboardingStatus: () => Promise<PaymentLinkActivation>;
};

const CollectPaymentModal: React.FC<Props> = ({
    open,
    onClose,
    invoice,
    step,
    onStepChange,
    onPaymentSuccess,
    resolveOnboardingStatus,
}) => {
    const [paymentLinkData, setPaymentLinkData] = useState<SendPaymentLinkFormValues | null>(null);
    const [paymentLink, setPaymentLink] = useState<string | null>(null);
    const [paymentLinkExpiresAt, setPaymentLinkExpiresAt] = useState<string | undefined>(undefined);
    const [needsOnboarding, setNeedsOnboarding] = useState(false);
    const [kybStatus, setKybStatus] = useState<PaymentLinkActivation['kybStatus']>(null);
    const [loadingStep, setLoadingStep] = useState<CollectPaymentStep | null>(null);
    const { title, subtitle } = COLLECT_PAYMENT_STEP_META[step];
    const isSuccessStep = COLLECT_PAYMENT_SUCCESS_STEPS.includes(step);

    const handleStepSelect = async (nextStep: CollectPaymentStep) => {
        if (loadingStep) return;

        if (nextStep === 'send-link') {
            setLoadingStep(nextStep);
            try {
                const result = await resolveOnboardingStatus();
                if (!result.isOnboarded) {
                    setKybStatus(result.kybStatus);
                    setNeedsOnboarding(true);
                    return;
                }
            } finally {
                setLoadingStep(null);
            }
        }
        onStepChange(nextStep);
    };

    return (
        <>
            <Modal
                open={open}
                onCancel={() => {
                    setPaymentLinkData(null);
                    setPaymentLink(null);
                    onClose();
                }}
                width={520}
                centered
                footer={null}
                closable={false}
                destroyOnHidden
                className="[&_.ant-modal-content]:rounded-[20px] [&_.ant-modal-content]:p-7"
            >
                <Flex vertical gap={12}>
                    {!isSuccessStep && (
                        <>
                            <LeftHeader title={title} description={subtitle} />

                            {/* Invoice summary card */}
                            <Flex
                                justify="space-between"
                                align="center"
                                className="bg-[#F8FAFC] rounded-2xl px-5 py-3"
                            >
                                <Flex vertical gap={4}>
                                    <Typography.Text className="text-[#101828] text-sm font-semibold block">
                                        {invoice?.prefix
                                            ? `${invoice.prefix}${invoice.invoiceNumber}`
                                            : invoice?.invoiceNumber}
                                    </Typography.Text>
                                    <Typography.Text className="text-[#475569] text-xs font-normal block">
                                        {invoice?.name}
                                    </Typography.Text>
                                </Flex>
                                <Typography.Text className="text-green-700 text-base font-semibold">
                                    {formatCurrencyAmount(
                                        invoice?.originalAmountDue ?? invoice?.amountDue ?? 0,
                                        invoice?.currency
                                    )}
                                </Typography.Text>
                            </Flex>
                        </>
                    )}

                    {/* Dynamic content */}
                    {step === 'options' && (
                        <CollectPaymentOptions
                            onSelect={handleStepSelect}
                            loadingStep={loadingStep}
                            // Payment links are INR-only: a foreign-currency export
                            // invoice can be recorded manually but not sent a link.
                            hiddenOptionIds={
                                invoice?.currency && invoice.currency !== 'INR'
                                    ? ['send-link']
                                    : undefined
                            }
                        />
                    )}
                    {step === 'send-link' && (
                        <SendPaymentLink
                            onCancel={onClose}
                            invoiceId={invoice?.id}
                            onSuccess={(values, link, expiresAt) => {
                                setPaymentLinkData(values);
                                setPaymentLink(link);
                                setPaymentLinkExpiresAt(expiresAt);
                                onStepChange('payment-link-created');
                            }}
                            initialValues={{
                                amount: invoice?.amountDue || invoice?.totalAmount || '',
                                customerName: invoice?.name || '',
                                customerPhone: invoice?.phoneNumber || '',
                            }}
                        />
                    )}
                    {step === 'upi' && (
                        <UpiCollect
                            invoice={invoice}
                            onSuccess={() => onStepChange('payment-received')}
                        />
                    )}
                    {step === 'record' && (
                        <RecordManually
                            invoice={invoice}
                            onCancel={onClose}
                            onPaymentSuccess={onPaymentSuccess}
                        />
                    )}
                    {step === 'payment-link-created' && paymentLinkData && paymentLink && (
                        <PaymentLinkCreated
                            values={paymentLinkData}
                            paymentLink={paymentLink}
                            expiresAt={paymentLinkExpiresAt}
                            onCreateAnother={() => onStepChange('send-link')}
                            title={title}
                            subtitle={subtitle}
                        />
                    )}
                    {step === 'payment-received' && (
                        <PaymentReceived invoice={invoice} onClose={onClose} title={title} />
                    )}
                </Flex>
            </Modal>

            <OnboardingRequiredModal
                open={needsOnboarding}
                onClose={() => setNeedsOnboarding(false)}
                kybStatus={kybStatus}
            />
        </>
    );
};

export default CollectPaymentModal;
