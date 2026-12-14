import { describe, expect, it } from 'vitest';

import { gstinMatchesState, isValidGstinChecksum } from '../../utils/gstin';

describe('GSTIN checks', () => {
    it('accepts GSTINs with a correct check digit', () => {
        expect(isValidGstinChecksum('27AAPFU0939F1ZV')).toBe(true);
        expect(isValidGstinChecksum('29AAACI1681G1ZL')).toBe(true);
    });

    it('rejects a wrong check digit (QA sheet example)', () => {
        expect(isValidGstinChecksum('29AAGCN1234A1Z5')).toBe(false);
        expect(isValidGstinChecksum('27AAPFU0939F1ZA')).toBe(false);
    });

    it('matches the state code to the selected state', () => {
        expect(gstinMatchesState('29AAACI1681G1ZL', 'Karnataka')).toBe(true);
        expect(gstinMatchesState('29AAACI1681G1ZL', 'KARNATAKA')).toBe(true);
        expect(gstinMatchesState('29AAACI1681G1ZL', 'Kerala')).toBe(false);
        expect(gstinMatchesState('37AAACI1681G1ZM', 'Andhra Pradesh')).toBe(true);
        expect(gstinMatchesState('35AAACI1681G1ZM', 'Andaman and Nicobar Islands')).toBe(true);
    });

    it('does not flag a state name it cannot map', () => {
        expect(gstinMatchesState('29AAACI1681G1ZL', 'Somewhere')).toBe(true);
        expect(gstinMatchesState('29AAACI1681G1ZL', '')).toBe(true);
    });
});
