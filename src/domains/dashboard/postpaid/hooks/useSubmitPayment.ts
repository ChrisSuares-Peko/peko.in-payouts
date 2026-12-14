import { useCallback, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { refreshPostpaidSummary } from './usePostpaidSummary';
import { submitPostpaidPayment } from '../api/postpaidApi';
import { PostpaidPayment, SubmitPaymentPayload } from '../types';

type Props = {
    onDone?: (payment: PostpaidPayment) => void;
};

const useSubmitPayment = ({ onDone }: Props = {}) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const submit = useCallback(
        async (payload: SubmitPaymentPayload) => {
            setIsSubmitting(true);
            const payment = await submitPostpaidPayment({ userType: role, userId: id }, payload);
            setIsSubmitting(false);
            if (!payment) return false;
            dispatch(
                showToast({
                    variant: 'success',
                    description:
                        'Payment submitted. Our team verifies it against the bank credit and closes the bill.',
                })
            );
            onDone?.(payment);
            refreshPostpaidSummary();
            return true;
        },
        [role, id, dispatch, onDone]
    );

    return { submit, isSubmitting };
};

export default useSubmitPayment;
