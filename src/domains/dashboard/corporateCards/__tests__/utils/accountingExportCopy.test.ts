import { describe, expect, it } from 'vitest';

import {
    CARD_ACCOUNT_BLOCKED_REASON,
    CARD_CONNECT_COPY,
    CARD_GUIDE,
    CARD_LOCKED_COPY,
    CARD_SETUP_STEPS,
} from '../../utils/accountingExportCopy';

describe('corporate cards accounting export copy', () => {
    it('walks the corporate through four steps, the card account being the second', () => {
        expect(CARD_SETUP_STEPS).toHaveLength(4);
        expect(CARD_SETUP_STEPS[1].title).toMatch(/card account/i);
        expect(CARD_CONNECT_COPY.steps).toBe(CARD_SETUP_STEPS);
    });

    it('keeps the guide questions unique and mentions where Peko purchases are exported', () => {
        const keys = CARD_GUIDE.faq.map(faq => faq.key);
        expect(new Set(keys).size).toBe(keys.length);
        expect(CARD_GUIDE.faq.some(faq => /reports/i.test(faq.answer))).toBe(true);
        expect(CARD_GUIDE.title).toMatch(/card/i);
    });

    it('explains the locked state and the blocking reason in card terms', () => {
        expect(CARD_LOCKED_COPY.benefits.length).toBeGreaterThan(3);
        expect(CARD_LOCKED_COPY.title).toMatch(/card/i);
        expect(CARD_ACCOUNT_BLOCKED_REASON).toBe('Set up the corporate card account first');
    });
});
