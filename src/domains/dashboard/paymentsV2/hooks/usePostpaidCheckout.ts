import { useCallback, useEffect, useRef, useState } from 'react';

import usePostpaidEligibility from './usePostpaidEligibility';
import { PaymentMode } from '../../payments/types/index';
import { isSelectableState, newIdempotencyKey } from '../utils/postpaidCheckout';

export type PostpaidPayResult = { ok: true } | { ok: false; reason?: string; message?: string };

type Args = {
    accessKey?: string;
    target?: string | null;
    totalAmount: number;
    selectedPayment: PaymentMode;
    setselectedPayment: (mode: PaymentMode) => void;
    setIsCashbackChecked: (checked: boolean) => void;
    removeCoupon: () => void;
    handlePostpaidPaymentRequest: (idempotencyKey: string) => Promise<PostpaidPayResult>;
};

const usePostpaidCheckout = ({
    accessKey,
    target,
    totalAmount,
    selectedPayment,
    setselectedPayment,
    setIsCashbackChecked,
    removeCoupon,
    handlePostpaidPaymentRequest,
}: Args) => {
    const eligibility = usePostpaidEligibility({ accessKey, amount: totalAmount, target });
    const [isConfirmOpen, setConfirmOpen] = useState(false);
    const [isPaying, setIsPaying] = useState(false);
    const keyRef = useRef(newIdempotencyKey());

    const isSelected = selectedPayment === PaymentMode.postpaid;
    const canPay = eligibility.enabled && isSelected && isSelectableState(eligibility.state);

    const { clearFailed } = eligibility;
    useEffect(() => {
        if (!isSelected) clearFailed();
    }, [isSelected, clearFailed]);

    const select = useCallback(() => {
        removeCoupon();
        setIsCashbackChecked(false);
        clearFailed();
        setselectedPayment(PaymentMode.postpaid);
    }, [removeCoupon, setIsCashbackChecked, clearFailed, setselectedPayment]);

    const confirm = useCallback(async () => {
        setIsPaying(true);
        const result = await handlePostpaidPaymentRequest(keyRef.current);
        setIsPaying(false);
        if (result.ok) return;
        setConfirmOpen(false);
        keyRef.current = newIdempotencyKey();
        eligibility.markFailed(result.reason);
    }, [handlePostpaidPaymentRequest, eligibility]);

    return {
        ...eligibility,
        isSelected,
        canPay,
        select,
        isConfirmOpen,
        openConfirm: () => setConfirmOpen(true),
        closeConfirm: () => setConfirmOpen(false),
        confirm,
        isPaying,
    };
};

export default usePostpaidCheckout;
