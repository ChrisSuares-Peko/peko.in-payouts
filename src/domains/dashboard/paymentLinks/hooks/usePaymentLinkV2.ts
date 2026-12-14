import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    cancelPaymentLinkV2,
    getPaymentLinkV2,
    notifyPaymentLinkV2,
    updatePaymentLinkV2,
} from '../api';
import type {
    PaymentLinkNotifyMedium,
    PaymentLinkV2,
    UpdatePaymentLinkV2Values,
} from '../types/paymentLinkTypes';

export type PaymentLinkV2Action = 'sms' | 'email' | 'update' | 'cancel';

export default function usePaymentLinkV2(linkId: number | null | undefined) {
    const { role, id: userId } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [isLoading, setIsLoading] = useState(Boolean(linkId));
    const [link, setLink] = useState<PaymentLinkV2 | null>(null);
    const [pendingAction, setPendingAction] = useState<PaymentLinkV2Action | null>(null);

    const fetchLink = useCallback(async () => {
        if (!linkId) return;
        const result = await getPaymentLinkV2({ userId, userType: role, id: linkId });
        if (result) {
            setLink(result);
        }
    }, [linkId, role, userId]);

    useEffect(() => {
        if (!linkId) {
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        fetchLink().finally(() => setIsLoading(false));
    }, [fetchLink, linkId]);

    const notify = useCallback(
        async (medium: PaymentLinkNotifyMedium) => {
            if (!linkId) return false;
            setPendingAction(medium);
            const sent = await notifyPaymentLinkV2({ userId, userType: role, id: linkId, medium });
            setPendingAction(null);
            if (sent) {
                dispatch(
                    showToast({
                        variant: 'success',
                        description:
                            medium === 'sms'
                                ? 'Payment link sent to the customer by SMS'
                                : 'Payment link sent to the customer by email',
                    })
                );
            }
            return sent;
        },
        [dispatch, linkId, role, userId]
    );

    const update = useCallback(
        async (values: UpdatePaymentLinkV2Values) => {
            if (!linkId) return false;
            setPendingAction('update');
            const result = await updatePaymentLinkV2({
                userId,
                userType: role,
                id: linkId,
                ...values,
            });
            setPendingAction(null);
            if (!result) return false;
            setLink(result);
            dispatch(showToast({ variant: 'success', description: 'Payment link updated' }));
            return true;
        },
        [dispatch, linkId, role, userId]
    );

    const cancel = useCallback(async () => {
        if (!linkId) return false;
        setPendingAction('cancel');
        const result = await cancelPaymentLinkV2({ userId, userType: role, id: linkId });
        setPendingAction(null);
        if (!result) return false;
        setLink(result);
        dispatch(showToast({ variant: 'success', description: 'Payment link cancelled' }));
        return true;
    }, [dispatch, linkId, role, userId]);

    return { isLoading, link, pendingAction, refetch: fetchLink, notify, update, cancel };
}
