import { useCallback, useEffect, useState } from 'react';

import { fetchAvailablePgMethods } from '@domains/dashboard/payments/api';
import { useAppSelector } from '@src/hooks/store';
import { accessKeys } from '@utils/accessKeys';

// Past this the page stops waiting and offers a retry; a late answer still applies when it arrives
const MAX_WAIT_MS = 6000;

// Plans gateway for this partner: its Razorpay row with "Use for plan subscriptions" on.
// A slow or failed lookup never guesses: paying waits for a retry, so nobody gets a wrong gateway.
export default function useSubscriptionGateway(enabled: boolean) {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isRazorpay, setIsRazorpay] = useState(false);
    const [isChecking, setIsChecking] = useState(enabled);
    const [hasFailed, setHasFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!enabled) {
            setIsChecking(false);
            setHasFailed(false);
            return undefined;
        }
        let active = true;
        setIsChecking(true);
        setHasFailed(false);
        const timer = setTimeout(() => {
            if (!active) return;
            setIsChecking(false);
            setHasFailed(true);
        }, MAX_WAIT_MS);
        fetchAvailablePgMethods({
            userId: id,
            userType: role,
            accessKey: accessKeys.purchaseSubscription,
        })
            .then(data => {
                if (!active) return;
                if (!data) {
                    setHasFailed(true);
                    return;
                }
                setHasFailed(false);
                if (data.planSubscriptionGateway) {
                    setIsRazorpay(data.planSubscriptionGateway === 'RAZORPAY');
                    return;
                }
                // Older backend without the switch: the plans service tick decided it
                setIsRazorpay(!!data.gateway?.available && data.gateway?.provider === 'RAZORPAY');
            })
            .catch(() => {
                if (active) setHasFailed(true);
            })
            .finally(() => {
                clearTimeout(timer);
                if (active) setIsChecking(false);
            });
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [enabled, id, role, attempt]);

    const retry = useCallback(() => setAttempt(n => n + 1), []);

    return { isRazorpay, isChecking, hasFailed, retry };
}
