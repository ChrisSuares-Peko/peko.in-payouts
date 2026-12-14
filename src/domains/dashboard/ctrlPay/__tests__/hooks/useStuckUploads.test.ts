import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useStuckUploads } from '../../hooks/useStuckUploads';
import { OnboardingDocument } from '../../types/onboarding';
import { STUCK_UPLOAD_THRESHOLD_MS } from '../../utils/onboarding';
import { checklistDocument } from '../fixtures';

const advance = (ms: number) =>
    act(() => {
        vi.advanceTimersByTime(ms);
    });

describe('useStuckUploads', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('flags a document that stays uploading past the threshold', () => {
        const docs = [checklistDocument('pan_card', 'PROCESSING'), checklistDocument('coi', 'UPLOADED')];
        const { result } = renderHook(() => useStuckUploads(docs));

        advance(STUCK_UPLOAD_THRESHOLD_MS - 10000);
        expect(result.current.stuck.size).toBe(0);

        advance(10000);
        expect([...result.current.stuck]).toEqual(['pan_card']);
    });

    it('clears the flag once the document finishes uploading', () => {
        let docs: OnboardingDocument[] = [checklistDocument('pan_card', 'PROCESSING')];
        const { result, rerender } = renderHook(() => useStuckUploads(docs));

        advance(STUCK_UPLOAD_THRESHOLD_MS);
        expect(result.current.stuck.has('pan_card')).toBe(true);

        docs = [checklistDocument('pan_card', 'UPLOADED')];
        rerender();
        expect(result.current.stuck.size).toBe(0);
    });

    it('restarts the clock when the document is uploaded again', () => {
        const docs = [checklistDocument('pan_card', 'PROCESSING')];
        const { result } = renderHook(() => useStuckUploads(docs));

        advance(STUCK_UPLOAD_THRESHOLD_MS);
        expect(result.current.stuck.has('pan_card')).toBe(true);

        act(() => result.current.reset('pan_card'));
        expect(result.current.stuck.size).toBe(0);

        advance(STUCK_UPLOAD_THRESHOLD_MS);
        expect(result.current.stuck.has('pan_card')).toBe(true);
    });
});
