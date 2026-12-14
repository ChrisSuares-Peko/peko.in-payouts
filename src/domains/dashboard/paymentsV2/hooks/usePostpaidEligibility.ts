import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';
import useServiceAccess from '@src/hooks/useSubscriptionCheck';
import { accessKeys } from '@utils/accessKeys';

import { getPostpaidEligibility } from '../../postpaid/api/postpaidApi';
import { PostpaidEligibility } from '../../postpaid/types';
import { hasPostpaidService, resolveOptionState, stateFromReason } from '../utils/postpaidCheckout';

type Args = {
    accessKey?: string;
    amount: number;
    target?: string | null;
};

const usePostpaidEligibility = ({ accessKey, amount, target }: Args) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const services = useAppSelector(state => state.reducer.services?.services?.data);
    const onPlan = useServiceAccess(accessKeys.pekoPostpaid) === true;
    const enabled = Boolean(accessKey) && hasPostpaidService(services) && onPlan;
    const supported = Boolean(target);

    const [eligibility, setEligibility] = useState<PostpaidEligibility | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isError, setIsError] = useState(false);
    const [lastAttemptFailed, setLastAttemptFailed] = useState(false);

    const refetch = useCallback(async () => {
        if (!enabled || !supported || !accessKey) return;
        setIsLoading(true);
        const data = await getPostpaidEligibility(
            { userType: role, userId: id },
            { service: accessKey, amount }
        );
        setIsError(!data);
        setEligibility(data ? data.eligibility : null);
        setIsLoading(false);
    }, [enabled, supported, accessKey, amount, role, id]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    const markFailed = useCallback(
        (reason?: string | null) => {
            setLastAttemptFailed(true);
            if (stateFromReason(reason) !== 'paymentFailed' || reason === 'DUPLICATE') refetch();
        },
        [refetch]
    );

    const clearFailed = useCallback(() => setLastAttemptFailed(false), []);

    const state = supported
        ? resolveOptionState({ isLoading, isError, data: eligibility, lastAttemptFailed })
        : 'unsupported';
    const visible = enabled && state !== 'notOnPlan';

    return { enabled, visible, state, eligibility, isLoading, refetch, markFailed, clearFailed };
};

export default usePostpaidEligibility;
