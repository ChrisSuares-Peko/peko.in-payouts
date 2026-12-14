import { useCallback, useRef, useState } from 'react';

import { useNavigate } from 'react-router-dom';

import { useAppSelector } from '@src/hooks/store';
import useUserInfo from '@src/hooks/useUserInfo';
import { paths } from '@src/routes/paths';
import { accessKeys } from '@utils/accessKeys';

import { doWalletPayment } from '../../payments/api';
import { PaymentGeneric, PaymentMode } from '../../payments/types';
import usePostpaidEligibility from '../../paymentsV2/hooks/usePostpaidEligibility';
import { POSTPAID_PAYMENT_URL, newIdempotencyKey } from '../../paymentsV2/utils/postpaidCheckout';

type Args = {
    amount: number;
    buildBody: () => PaymentGeneric;
};

const useSubscriptionPostpaid = ({ amount, buildBody }: Args) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const navigate = useNavigate();
    const { getUserServicesData } = useUserInfo();
    const eligibility = usePostpaidEligibility({
        accessKey: accessKeys.purchaseSubscription,
        amount,
        target: POSTPAID_PAYMENT_URL,
    });
    const { markFailed } = eligibility;
    const [isConfirmOpen, setConfirmOpen] = useState(false);
    const [isPaying, setIsPaying] = useState(false);
    const keyRef = useRef(newIdempotencyKey());

    const confirm = useCallback(async () => {
        setIsPaying(true);
        let reason: string | undefined;
        const resp = await doWalletPayment(
            {
                ...buildBody(),
                userId: id,
                userType: role,
                url: POSTPAID_PAYMENT_URL,
                paymentMode: PaymentMode.postpaid,
                idempotencyKey: keyRef.current,
            },
            error => {
                reason = (error?.data as { reason?: string } | undefined)?.reason;
            }
        );
        if (resp) {
            await getUserServicesData();
            setIsPaying(false);
            setConfirmOpen(false);
            navigate(`/${paths.plans.index}/${paths.plans.paymentsuccess}`);
            return;
        }
        setIsPaying(false);
        setConfirmOpen(false);
        keyRef.current = newIdempotencyKey();
        markFailed(reason);
    }, [buildBody, id, role, getUserServicesData, navigate, markFailed]);

    return {
        ...eligibility,
        isConfirmOpen,
        openConfirm: () => setConfirmOpen(true),
        closeConfirm: () => setConfirmOpen(false),
        confirm,
        isPaying,
    };
};

export type SubscriptionPostpaid = ReturnType<typeof useSubscriptionPostpaid>;

export default useSubscriptionPostpaid;
