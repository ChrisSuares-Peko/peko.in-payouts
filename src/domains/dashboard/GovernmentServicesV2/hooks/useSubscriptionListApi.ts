import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { VendorSubscription, getSubscriptionListApi } from '../apis';

// Doc §31 — every subscription (active/completed/churned) held by a business BID. Trademark
// Protection has no post-payment registration form, so this is the only place that shows what
// happened after the subscribing Create Order (doc §19).
export default function useSubscriptionListApi(bid?: string | null) {
    const { role, id: userId } = useAppSelector(state => state.reducer.auth);
    const [subscriptions, setSubscriptions] = useState<VendorSubscription[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!bid) {
            setSubscriptions([]);
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        getSubscriptionListApi(userId, role, bid).then(rows => {
            setSubscriptions(rows);
            setIsLoading(false);
        });
    }, [bid, userId, role]);

    return { subscriptions, isLoading };
}
