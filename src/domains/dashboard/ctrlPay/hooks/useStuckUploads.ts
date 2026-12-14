import { useCallback, useEffect, useReducer, useRef, useState } from 'react';

import { OnboardingDocument } from '../types/onboarding';
import { STUCK_UPLOAD_THRESHOLD_MS } from '../utils/onboarding';

const TICK_MS = 10000;

/**
 * Tracks how long each document has sat in PROCESSING (shown as "Uploading") and
 * flags the ones that pass STUCK_UPLOAD_THRESHOLD_MS so the user can be told to
 * upload them again. The checklist API carries no timestamps, so the clock starts
 * when this screen first sees the document processing, and restarts on `reset`.
 */
export const useStuckUploads = (docs: OnboardingDocument[]) => {
    const startedAt = useRef<Record<string, number>>({});
    const [now, setNow] = useState(() => Date.now());
    const [, rerender] = useReducer((count: number) => count + 1, 0);

    const processing = docs.filter(doc => doc.status === 'PROCESSING').map(doc => doc.fileName);
    const processingKey = processing.join('|');

    useEffect(() => {
        const current = Date.now();
        const next: Record<string, number> = {};
        processing.forEach(fileName => {
            next[fileName] = startedAt.current[fileName] ?? current;
        });
        startedAt.current = next;
        // processingKey captures every change to `processing`
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [processingKey]);

    useEffect(() => {
        if (!processingKey) return undefined;
        const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
        return () => window.clearInterval(timer);
    }, [processingKey]);

    const reset = useCallback((fileName: string) => {
        const current = Date.now();
        startedAt.current[fileName] = current;
        setNow(current);
        rerender();
    }, []);

    const stuck = new Set(
        processing.filter(fileName => {
            const started = startedAt.current[fileName];
            return started !== undefined && now - started >= STUCK_UPLOAD_THRESHOLD_MS;
        })
    );

    return { stuck, reset };
};
