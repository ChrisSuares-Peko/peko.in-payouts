import { useCallback, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { refreshPostpaidSummary } from './usePostpaidSummary';
import { activatePostpaid } from '../api/postpaidApi';
import { BillPaymentMethod, PostpaidAccount } from '../types';

type Props = {
    onDone?: (account: PostpaidAccount) => void;
};

const useActivatePostpaid = ({ onDone }: Props = {}) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isActivating, setIsActivating] = useState(false);

    const activate = useCallback(
        async (applicationId: string, paymentMethod: BillPaymentMethod) => {
            setIsActivating(true);
            const res = await activatePostpaid({ userType: role, userId: id }, applicationId, {
                paymentMethod,
                agreementAccepted: true,
            });
            setIsActivating(false);
            if (!res) return false;
            dispatch(showToast({ variant: 'success', description: 'Peko Postpaid is active.' }));
            onDone?.(res.account);
            refreshPostpaidSummary();
            return true;
        },
        [role, id, dispatch, onDone]
    );

    return { activate, isActivating };
};

export default useActivatePostpaid;
