import { useCallback, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { createPaymentLinkV2 } from '../api';
import type { FormState } from '../components/createPaymentLink/CreatePaymentLinkModal.types';
import type { PaymentLinkType } from '../types/paymentLinkTypes';
import { toLinkExpireBy } from '../utils/data';

export const useCreatePaymentLinkV2 = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [loading, setLoading] = useState(false);

    const createLinkV2 = useCallback(
        async (values: FormState, type: PaymentLinkType) => {
            const customerName = values.customerName.trim();
            const customerEmail = values.customerEmail.trim();
            const purposeMessage = values.purposeMessage.trim();

            setLoading(true);
            const response = await createPaymentLinkV2({
                userId: id,
                userType: role,
                type,
                accessKey: 'payment_link',
                amount: Number(values.amount),
                customerPhone: values.customerPhone.trim(),
                ...(customerName ? { customerName } : {}),
                ...(customerEmail ? { customerEmail } : {}),
                ...(purposeMessage ? { purpose_message: purposeMessage } : {}),
                ...(values.expiryDate ? { expireBy: toLinkExpireBy(values.expiryDate) } : {}),
                ...(values.acceptPartial
                    ? {
                          acceptPartial: true,
                          ...(values.firstMinPartialAmount
                              ? { firstMinPartialAmount: Number(values.firstMinPartialAmount) }
                              : {}),
                      }
                    : {}),
                notifySms: values.notifySms,
                notifyEmail: values.notifyEmail,
            });
            setLoading(false);
            return response;
        },
        [id, role]
    );

    return { loading, createLinkV2 };
};
