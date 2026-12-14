import { useCallback, useEffect, useMemo, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';
import { PrototypeNupayStatus } from '@src/prototype/slices/nupayStatusSlice';

import { getNupayOnboardingStatus } from '../api';
import { NupayOnboardingStatusData } from '../types';

// PROTOTYPE-SETUP: no call to payment/nupay/onboarding-status in the prototype. The status comes from the
// Prototype nav's NuPay switch (persisted in redux) and is shaped like the live response, so
// PayoutActivation's own logic routes it: SUCCESS -> dashboard, PENDING -> under review,
// FAILED -> rejected, NOT_STARTED (no onboarding record, i.e. null) -> activation form.
// The live implementation is kept below as useNupayMerchantsLive.
const buildPrototypeStatus = (status: PrototypeNupayStatus): NupayOnboardingStatusData | null => {
    if (status === 'NOT_STARTED') return null;
    return {
        mid: 'NPMID0010458',
        nupayRefNo: 'NUPAY-REF-2026-004521',
        onboardingStatus: status,
        credentialsLink: null,
        productType: 'PAYOUT',
        onboardedAt: status === 'SUCCESS' ? '2026-11-18T10:24:00.000Z' : null,
        createdAt: '2026-11-17T08:05:00.000Z',
        rejectionReason:
            status === 'FAILED'
                ? 'The cancelled cheque uploaded is unclear and the account holder name could not be verified.'
                : null,
        vaNumber: status === 'SUCCESS' ? 'NPAY0010458221' : null,
        vaIfsc: status === 'SUCCESS' ? 'YESB0CMSNOC' : null,
    };
};

// PROTOTYPE-SETUP: original live implementation, kept unchanged for when the prototype goes back to the API.
export function useNupayMerchantsLive() {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setLoading] = useState(true);
    const [statusData, setStatusData] = useState<NupayOnboardingStatusData | null>(null);

    const fetchStatus = useCallback(async () => {
        setLoading(true);
        const res = await getNupayOnboardingStatus(role, id);
        setStatusData(res);
        setLoading(false);
        return res;
    }, [role, id]);

    useEffect(() => {
        fetchStatus();
    }, [fetchStatus]);

    return { statusData, isLoading, fetchStatus };
}

export default function useNupayMerchants() {
    const prototypeStatus = useAppSelector(state => state.reducer.prototypeNupayStatus.status);
    const statusData = useMemo(() => buildPrototypeStatus(prototypeStatus), [prototypeStatus]);

    const fetchStatus = useCallback(async () => statusData, [statusData]);

    return { statusData, isLoading: false, fetchStatus };
}
