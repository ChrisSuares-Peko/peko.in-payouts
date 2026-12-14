import { useEffect } from 'react';

import { Flex, Modal, Switch, Typography } from 'antd';
import { useFormikContext } from 'formik';

import { PaymentMethodFormValues } from '../../types/paymentMethods';
import { isRazorpayGatewayRow } from '../../utils/paymentMethods';

const { Text } = Typography;

export const PLAN_SUBSCRIPTION_LABEL = 'Use for plan subscriptions (auto-pay)';

const confirmText = (isDefaultPartner: boolean) =>
    isDefaultPartner
        ? 'This is the Default row: plan auto-pay, one-time annual plans and add-ons for ALL customers not linked to a partner will go through Razorpay instead of Cashfree.'
        : "Plan auto-pay, one-time annual plans and add-ons for this partner's customers will go through Razorpay instead of Cashfree.";

type Props = {
    // Partner the row had when the drawer opened; undefined when adding a new row
    savedPartnerId?: string | number;
};

const PlanSubscriptionSwitch = ({ savedPartnerId }: Props) => {
    const { values, setFieldValue } = useFormikContext<PaymentMethodFormValues>();
    const [modal, contextHolder] = Modal.useModal();
    // The backend turns the switch off when a row moves partner; it is turned on again after saving
    const partnerChanged =
        savedPartnerId !== undefined && String(values.partnerId) !== String(savedPartnerId);

    useEffect(() => {
        if (partnerChanged && values.isPlanSubscriptionGateway) {
            setFieldValue('isPlanSubscriptionGateway', false);
        }
    }, [partnerChanged, values.isPlanSubscriptionGateway, setFieldValue]);

    if (!isRazorpayGatewayRow(values)) return null;

    const handleChange = (checked: boolean) => {
        if (!checked) {
            setFieldValue('isPlanSubscriptionGateway', false);
            return;
        }
        modal.confirm({
            title: 'Move plan subscriptions to Razorpay?',
            content: confirmText(values.partnerId === 'default'),
            okText: 'Turn on',
            centered: true,
            onOk: () => setFieldValue('isPlanSubscriptionGateway', true),
        });
    };

    return (
        <Flex vertical gap={4} className="mb-6">
            {contextHolder}
            <Flex align="center" justify="space-between" gap={12}>
                <Text className="text-sm font-medium text-textHeadings">
                    {PLAN_SUBSCRIPTION_LABEL}
                </Text>
                <Switch
                    checked={values.isPlanSubscriptionGateway}
                    disabled={partnerChanged}
                    onChange={handleChange}
                    aria-label={PLAN_SUBSCRIPTION_LABEL}
                />
            </Flex>
            {partnerChanged && (
                <Text className="text-xs text-warning">
                    Save the partner change first, then turn this on for the new partner.
                </Text>
            )}
            <Text className="text-xs text-textBody">
                Plans run on the separate Razorpay Subscriptions account; the transaction limits
                below don&apos;t apply to them. Services can be left empty if this row is only for
                plans.
            </Text>
        </Flex>
    );
};

export default PlanSubscriptionSwitch;
