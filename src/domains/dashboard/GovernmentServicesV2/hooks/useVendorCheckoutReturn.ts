import { useEffect, useState } from 'react';

import { useNavigate, useSearchParams } from 'react-router-dom';

import { useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';

import { VendorCheckoutStatus, getVendorCheckoutStatusApi } from '../apis/vendorCheckout';
import { resolveGovtServiceFormSegment } from '../utils';
import { PendingVendorCheckout, clearPendingCheckout, readPendingCheckout } from '../utils/vendorCheckout';

// checking: waiting on the webhook · failed: it said so · waiting: gave up polling · unknown: no checkout found
export type CheckoutReturnState = 'checking' | 'failed' | 'waiting' | 'unknown';

const POLL_INTERVAL_MS = 3000;
const MAX_POLLS = 20;

// Same service/form paths My Applications' Continue builds, from what the server knows of the row.
const toCheckoutTarget = (status: Extract<VendorCheckoutStatus, { found: true }>): PendingVendorCheckout => {
    const servicePath = `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${Number(status.vendorCatalogId)}`;
    const formSegment = resolveGovtServiceFormSegment(status.serviceName, status.variantName, status.serviceId);
    return {
        applicationRowId: status.applicationRowId,
        serviceName: status.serviceName ?? '',
        servicePath,
        formPath: `${servicePath}/${formSegment}`,
    };
};

// Polls what IndiaFilings' webhook recorded; once paid, goes straight to the application form like
// the normal payment flow does. The return URL's estimate_id wins, so a checkout link paid on
// another device still resolves; without it, falls back to the checkout this browser started.
export default function useVendorCheckoutReturn() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const estimateId = searchParams.get('estimate_id')?.trim() ?? '';
    const { role, id: userId } = useAppSelector(state => state.reducer.auth);
    const [saved] = useState<PendingVendorCheckout | null>(readPendingCheckout);
    const [pending, setPending] = useState<PendingVendorCheckout | null>(estimateId ? null : saved);
    const [state, setState] = useState<CheckoutReturnState>(estimateId || saved ? 'checking' : 'unknown');

    useEffect(() => {
        if (state !== 'checking') return undefined;
        let query: { estimateId: string } | { applicationRowId: number } | null = null;
        if (estimateId) query = { estimateId };
        else if (saved) query = { applicationRowId: saved.applicationRowId };
        if (!query) return undefined;
        const lookup = query;
        let cancelled = false;
        let polls = 0;
        let timer: ReturnType<typeof setTimeout> | undefined;

        const poll = async () => {
            polls += 1;
            const status = await getVendorCheckoutStatusApi(userId, role, lookup);
            if (cancelled) return;
            if (status && !status.found) {
                setState('unknown');
                return;
            }
            if (status?.found) {
                const target = toCheckoutTarget(status);
                setPending(target);
                if (status.paymentStatus === 'COMPLETED') {
                    if (saved?.applicationRowId === target.applicationRowId) clearPendingCheckout();
                    navigate(target.formPath, { replace: true, state: { applicationRowId: target.applicationRowId } });
                    return;
                }
                if (status.paymentStatus === 'FAILED') {
                    setState('failed');
                    return;
                }
            }
            if (polls >= MAX_POLLS) {
                setState('waiting');
                return;
            }
            timer = setTimeout(poll, POLL_INTERVAL_MS);
        };

        poll();
        return () => {
            cancelled = true;
            if (timer) clearTimeout(timer);
        };
    }, [estimateId, saved, state, userId, role, navigate]);

    const checkAgain = () => setState('checking');

    return { state, pending, checkAgain };
}
