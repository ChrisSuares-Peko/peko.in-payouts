import { useEffect, useSyncExternalStore } from 'react';

import { UserRole } from '@customtypes/general';
import { hasPostpaidService } from '@src/domains/dashboard/paymentsV2/utils/postpaidCheckout';
import { useAppSelector } from '@src/hooks/store';

import { getPostpaidApplication, getPostpaidSummary } from '../api/postpaidApi';
import { PostpaidSummary } from '../types';
import { firstIncompleteStep } from '../utils/entry';
import { sessionKeyOf } from '../utils/promoDismiss';

export type SummaryStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface SummarySnapshot {
    status: SummaryStatus;
    summary: PostpaidSummary | null;
    fetchedAt: number | null;
}

type SummarySession = { key: string; userType: string; userId: number };

const STALE_MS = 60 * 1000;

const EMPTY: SummarySnapshot = { status: 'idle', summary: null, fetchedAt: null };

const HIDDEN: SummarySnapshot = { status: 'ready', summary: { state: 'hidden' }, fetchedAt: null };

let snapshot: SummarySnapshot = EMPTY;
let session: SummarySession | null = null;
let inFlight: Promise<void> | null = null;
let latestRequest = 0;
const listeners = new Set<() => void>();

const emit = (next: SummarySnapshot) => {
    snapshot = next;
    listeners.forEach(listener => listener());
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

const getSnapshot = () => snapshot;

const withDraftStep = async (
    summary: PostpaidSummary,
    target: SummarySession
): Promise<PostpaidSummary> => {
    if (summary.state !== 'draft' || !summary.application) return summary;
    const result = await getPostpaidApplication(
        { userType: target.userType, userId: target.userId },
        true
    );
    const application = result ? result.application : null;
    if (!application || application.status !== 'draft') return summary;
    try {
        const nextStep = firstIncompleteStep(application);
        return { ...summary, application: { ...summary.application, nextStep } };
    } catch {
        return summary;
    }
};

const fetchNow = (target: SummarySession): Promise<void> => {
    latestRequest += 1;
    const request = latestRequest;
    if (!snapshot.summary) emit({ ...snapshot, status: 'loading' });
    const pending = getPostpaidSummary({ userType: target.userType, userId: target.userId })
        .then(async result => (result ? withDraftStep(result, target) : result))
        .then(result => {
            if (request !== latestRequest || session?.key !== target.key) return;
            if (result) {
                emit({ status: 'ready', summary: result, fetchedAt: Date.now() });
            } else if (snapshot.summary) {
                emit({ ...snapshot, status: 'ready' });
            } else {
                emit({ status: 'error', summary: null, fetchedAt: null });
            }
        });
    inFlight = pending.finally(() => {
        if (request === latestRequest) inFlight = null;
    });
    return inFlight;
};

const ensureFresh = () => {
    if (!session || inFlight) return;
    if (snapshot.fetchedAt && Date.now() - snapshot.fetchedAt < STALE_MS) return;
    fetchNow(session);
};

const setSession = (next: SummarySession | null) => {
    if (session?.key === next?.key) return;
    session = next;
    inFlight = null;
    latestRequest += 1;
    emit(EMPTY);
};

export const refreshPostpaidSummary = (): Promise<void> =>
    session ? fetchNow(session) : Promise.resolve();

const usePostpaidSummary = () => {
    const { role, id, subCorporateId } = useAppSelector(state => state.reducer.auth);
    const services = useAppSelector(state => state.reducer.services?.services?.data);
    const corporate = role === UserRole.CORPORATE;
    const enabled = corporate && hasPostpaidService(services);
    const key = sessionKeyOf({ id, subCorporateId });

    useEffect(() => {
        setSession(corporate ? { key, userType: role, userId: id } : null);
        if (enabled) ensureFresh();
    }, [corporate, enabled, key, role, id]);

    useEffect(() => {
        if (!enabled) return undefined;
        const onFocus = () => ensureFresh();
        window.addEventListener('focus', onFocus);
        return () => window.removeEventListener('focus', onFocus);
    }, [enabled]);

    const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    return { ...(enabled ? current : HIDDEN), refresh: refreshPostpaidSummary };
};

export default usePostpaidSummary;
