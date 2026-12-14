import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { completeRazorpayPlan, getRazorpayPlanStatus } from '../api/razorpay';
import { RazorpayMandateStatus, RazorpayPlanKind } from '../types/razorpay';

const POLL_INTERVAL_MS = 5000;
// A UPI AutoPay approval can take a few minutes in the customer's UPI app
const POLL_WINDOW_MS = 10 * 60 * 1000;

export type AutoPayWaitState = RazorpayMandateStatus | 'TIMED_OUT';

// Settles the plan payment once (backend reads Razorpay), then polls until SUCCESS / FAILED
export default function useRazorpayMandateStatus(
    paymentRefId: string | null,
    kind: RazorpayPlanKind = 'AUTO_PAY'
) {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [status, setStatus] = useState<AutoPayWaitState>('PENDING');

    useEffect(() => {
        if (!paymentRefId) return undefined;
        const user = { userId: id, userType: role };
        let stopped = false;
        let timer: ReturnType<typeof setTimeout>;
        const startedAt = Date.now();

        const check = async (first: boolean) => {
            const resp = first
                ? await completeRazorpayPlan(user, paymentRefId, kind)
                : await getRazorpayPlanStatus(user, paymentRefId, kind);
            if (stopped) return;
            // Server answered with an error (already toasted): stop rather than toast every 5s
            if (resp === null) {
                setStatus('TIMED_OUT');
                return;
            }
            const next = resp ? resp.status : 'PENDING';
            setStatus(next);
            if (next === 'SUCCESS' || next === 'FAILED' || next === 'PAID_NOT_ACTIVATED') return;
            if (Date.now() - startedAt >= POLL_WINDOW_MS) {
                setStatus('TIMED_OUT');
                return;
            }
            timer = setTimeout(() => check(false), POLL_INTERVAL_MS);
        };
        check(true);

        return () => {
            stopped = true;
            clearTimeout(timer);
        };
    }, [paymentRefId, kind, id, role]);

    return status;
}
