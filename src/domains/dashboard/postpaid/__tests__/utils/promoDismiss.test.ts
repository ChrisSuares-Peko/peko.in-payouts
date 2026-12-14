import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hidePromo, isPromoHidden, promoHideKey, sessionKeyOf } from '../../utils/promoDismiss';

const NOW = Date.parse('2026-12-03T06:00:00.000Z');

beforeEach(() => window.localStorage.clear());

afterEach(() => vi.restoreAllMocks());

describe('sessionKeyOf', () => {
    it('keys a company login by its id and a sub-user by both ids', () => {
        expect(sessionKeyOf({ id: 11, subCorporateId: 0 })).toBe('11');
        expect(sessionKeyOf({ id: 11, subCorporateId: 7 })).toBe('11-7');
    });
});

describe('hidePromo and isPromoHidden', () => {
    it('hides the marketing for 30 days for that user only', () => {
        expect(hidePromo('11', NOW)).toBe(true);

        expect(window.localStorage.getItem(promoHideKey('11'))).toBe('2027-01-02T06:00:00.000Z');
        expect(isPromoHidden('11', NOW + 29 * 86400000)).toBe(true);
        expect(isPromoHidden('11', NOW + 30 * 86400000)).toBe(false);
        expect(isPromoHidden('11-7', NOW)).toBe(false);
    });

    it('treats a missing, unreadable or past value as not hidden', () => {
        expect(isPromoHidden('11', NOW)).toBe(false);
        window.localStorage.setItem(promoHideKey('11'), 'not a date');
        expect(isPromoHidden('11', NOW)).toBe(false);
        window.localStorage.setItem(promoHideKey('11'), '2026-01-01T00:00:00.000Z');
        expect(isPromoHidden('11', NOW)).toBe(false);
    });

    it('survives a blocked storage', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });

        expect(isPromoHidden('11', NOW)).toBe(false);
        expect(hidePromo('11', NOW)).toBe(false);
    });
});
