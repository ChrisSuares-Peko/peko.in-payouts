import { useEffect, useState } from 'react';

import { useNavigate } from 'react-router-dom';

import { UserPayload } from '@customtypes/general';
import {
    loadRazorpayScript,
    openRazorpayCheckout,
} from '@domains/dashboard/payments/utils/razorpayCheckout';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import {
    completeRazorpayPlan,
    startRazorpayAddonOrder,
    startRazorpayAutoPay,
    startRazorpayPlanOrder,
} from '../api/razorpay';
import {
    RazorpayAddonPaymentPayload,
    RazorpayAutoPayMethod,
    RazorpayPlanKind,
    RazorpayPlanPaymentPayload,
} from '../types/razorpay';

// What any of the start calls resolves to (auto-renewal signup, one-time plan or add-on order)
type Started = Awaited<ReturnType<typeof startRazorpayAutoPay | typeof startRazorpayPlanOrder>>;

// Checkout's recurring flag: cards take true, UPI Autopay takes "1"; one-time payments send none
const recurringFlagFor = (started: Started, kind: RazorpayPlanKind) => {
    if (kind !== 'AUTO_PAY' || !started) return undefined;
    return 'method' in started && started.method === 'UPI' ? ('1' as const) : (true as const);
};

// Razorpay plan payments (auto-renewal, one-time annual and add-ons).
// Separate from usePaymentRequset (Cashfree), which stays untouched.
export default function useRazorpayPlanPayment(preloadScript: boolean) {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [autoPayMethod, setAutoPayMethod] = useState<RazorpayAutoPayMethod>('CARD');
    const [isRazorpayLoading, setIsRazorpayLoading] = useState(false);

    // Cashfree white-labels never load Razorpay's script; paying loads it on demand anyway
    useEffect(() => {
        if (preloadScript) loadRazorpayScript();
    }, [preloadScript]);

    // null = ApiClient already toasted the backend's message; anything else gets a generic one
    const stopWithError = (result: unknown) => {
        setIsRazorpayLoading(false);
        if (result !== null) {
            dispatch(
                showToast({
                    description: 'Something went wrong. Please try after some time',
                    variant: 'error',
                })
            );
        }
    };

    const goToPending = (paymentRefId: string, kind: RazorpayPlanKind) =>
        navigate(
            `/${paths.plans.index}/${paths.plans.autoPayPending}?ref=${paymentRefId}&kind=${kind}`
        );

    const payWithRazorpay = async (
        start: (user: UserPayload) => Promise<Started>,
        kind: RazorpayPlanKind,
        description: string
    ) => {
        const user = { userId: id, userType: role };
        setIsRazorpayLoading(true);

        const started = await start(user);
        if (!started) {
            stopWithError(started);
            return;
        }
        if (!(await loadRazorpayScript())) {
            stopWithError(false);
            return;
        }

        const result = await openRazorpayCheckout({
            keyId: started.keyId,
            amount: started.amount,
            currency: started.currency,
            razorpayOrderId: started.razorpayOrderId,
            // Auto-renewal: the first payment also registers the mandate for this customer
            customerId: 'customerId' in started ? started.customerId : undefined,
            recurring: recurringFlagFor(started, kind),
            description,
            prefill: started.prefill,
        });

        if ('success' in result) {
            goToPending(started.paymentRefId, kind);
            return;
        }
        if ('dismissed' in result) {
            // A payment can still go through after the modal closes, so ask the backend once
            const status = await completeRazorpayPlan(user, started.paymentRefId, kind);
            if (status && status.status !== 'PENDING') {
                goToPending(started.paymentRefId, kind);
                return;
            }
            setIsRazorpayLoading(false);
            return;
        }
        stopWithError(false);
    };

    return {
        autoPayMethod,
        setAutoPayMethod,
        isRazorpayLoading,
        payWithRazorpayAutoPay: (payload: RazorpayPlanPaymentPayload) =>
            payWithRazorpay(
                user => startRazorpayAutoPay(user, { ...payload, method: autoPayMethod }),
                'AUTO_PAY',
                'Plan subscription with auto-renewal'
            ),
        payWithRazorpayOneTime: (payload: RazorpayPlanPaymentPayload) =>
            payWithRazorpay(
                user => startRazorpayPlanOrder(user, payload),
                'ONE_TIME',
                'Annual plan, one-time payment'
            ),
        payWithRazorpayAddon: (payload: RazorpayAddonPaymentPayload) =>
            payWithRazorpay(user => startRazorpayAddonOrder(user, payload), 'ONE_TIME', 'Add-on'),
    };
}
