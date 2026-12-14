import { useCallback, useState } from 'react';

import { load } from '@cashfreepayments/cashfree-js';

import { ENV } from '@src/config-global';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { refreshPostpaidSummary } from './usePostpaidSummary';
import { setPostpaidAutopay, startPostpaidMandate } from '../api/postpaidApi';

type Props = {
    onChanged?: () => void;
};

const useAutopaySetup = ({ onChanged }: Props = {}) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isBusy, setIsBusy] = useState(false);

    const toast = useCallback(
        (variant: 'success' | 'error', description: string) =>
            dispatch(showToast({ variant, description })),
        [dispatch]
    );

    const setAutopay = useCallback(
        async (enabled: boolean) => {
            setIsBusy(true);
            const res = await setPostpaidAutopay({ userType: role, userId: id }, enabled);
            setIsBusy(false);
            if (!res) return false;
            toast(
                'success',
                enabled ? 'Autopay turned on.' : 'Bills are now paid by bank transfer.'
            );
            onChanged?.();
            refreshPostpaidSummary();
            return true;
        },
        [role, id, toast, onChanged]
    );

    const startMandate = useCallback(async () => {
        setIsBusy(true);
        const mandate = await startPostpaidMandate({ userType: role, userId: id });
        if (!mandate) {
            setIsBusy(false);
            return false;
        }
        try {
            const cashfree = await load({ mode: ENV === 'production' ? 'production' : 'sandbox' });
            await cashfree.subscriptionsCheckout({ subsSessionId: mandate.sessionId });
            return true;
        } catch {
            toast('error', 'The card mandate page could not be opened. Please try again.');
            return false;
        } finally {
            setIsBusy(false);
        }
    }, [role, id, toast]);

    return { setAutopay, startMandate, isBusy };
};

export default useAutopaySetup;
