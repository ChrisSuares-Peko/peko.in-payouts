import { describe, expect, it } from 'vitest';

import { EntityType } from '../../types';
import { capitalUnderstandingNotes, formatINR } from '../../utils/opc';

describe('capitalUnderstandingNotes', () => {
    it('states the OPC single-shareholder rule for an OPC', () => {
        const notes = capitalUnderstandingNotes(EntityType.OPC);

        expect(notes).toContain('OPC: exactly 1 shareholder');
        expect(notes).not.toContain('Private Limited: 2–200 shareholders');
    });

    it('states the Pvt Ltd 2–200 rule for any other entity, or none', () => {
        expect(capitalUnderstandingNotes(EntityType.PRIVATE_LIMITED)).toContain('Private Limited: 2–200 shareholders');
        expect(capitalUnderstandingNotes()).toContain('Private Limited: 2–200 shareholders');
        expect(capitalUnderstandingNotes()).not.toContain('OPC: exactly 1 shareholder');
    });
});

describe('formatINR', () => {
    it('formats with Indian digit grouping', () => {
        expect(formatINR(100000)).toBe('₹1,00,000');
        expect(formatINR(1000000)).toBe('₹10,00,000');
        expect(formatINR(10)).toBe('₹10');
    });
});
