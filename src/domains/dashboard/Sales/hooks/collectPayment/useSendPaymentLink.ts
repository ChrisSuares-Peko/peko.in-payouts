import { useState } from 'react';

import { createPaymentLinkV2 } from '@domains/dashboard/paymentLinks/api';
import { useAppSelector } from '@src/hooks/store';

import { SendPaymentLinkFormValues } from '../../types/CollectPayment';

const useSendPaymentLink = (documentId?: string) => {
    const { id: userId, role: userType } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(false);

    const generatePaymentLink = async (
        values: SendPaymentLinkFormValues,
        onSuccess: (
            values: SendPaymentLinkFormValues,
            paymentLink: string,
            expiresAt?: string
        ) => void
    ) => {
        const customerName = values.customerName.trim();
        setIsLoading(true);
        const link = await createPaymentLinkV2({
            userId,
            userType,
            type: 'standard',
            accessKey: 'invoice',
            ...(documentId ? { invoiceId: String(documentId) } : {}),
            amount: Number(values.amount),
            customerPhone: values.customerPhone.trim(),
            purpose_message: 'Invoice payment',
            ...(customerName ? { customerName } : {}),
        });
        setIsLoading(false);
        if (link) {
            onSuccess(values, link.paymentLink, link.expiresAt ?? undefined);
        }
    };

    return { generatePaymentLink, isLoading };
};

export default useSendPaymentLink;
