import { describe, expect, it } from 'vitest';

import {
    filterLocations,
    findLocation,
    LOCATION_CHARACTERS_MESSAGE,
    LOCATION_LENGTH_MESSAGE,
    locationNameError,
    normalizeLocationName,
    sortLocations,
} from '../../utils/location';

describe('Location rules', () => {
    it('removes leading, trailing and repeated spaces', () => {
        expect(normalizeLocationName(' Srinagar   Branch ')).toBe('Srinagar Branch');
        expect(normalizeLocationName(null)).toBe('');
    });

    it('allows letters, numbers, spaces and , . & ( ) / - up to 50 characters', () => {
        expect(locationNameError('R&D (HQ) / Block-B, 2nd Floor.')).toBeNull();
        expect(locationNameError('')).toBeNull();
        expect(locationNameError('A'.repeat(50))).toBeNull();
    });

    it('refuses other characters, a non letter or number start, and over 50 characters', () => {
        expect(locationNameError('Sri@HQ')).toBe(LOCATION_CHARACTERS_MESSAGE);
        expect(locationNameError('-Pune')).toBe(LOCATION_CHARACTERS_MESSAGE);
        expect(locationNameError('A'.repeat(51))).toBe(LOCATION_LENGTH_MESSAGE);
    });

    it('lists Remote first, then A to Z, each name once whatever the letter case', () => {
        expect(sortLocations(['mumbai', 'Bengaluru', 'REMOTE', 'Mumbai', 'agra'])).toEqual([
            'Remote',
            'agra',
            'Bengaluru',
            'mumbai',
        ]);
        expect(sortLocations([])).toEqual(['Remote']);
    });

    it('finds and filters whatever the letter case', () => {
        const list = ['Remote', 'Navi Mumbai', 'Mumbai'];
        expect(findLocation(list, ' MUMBAI ')).toBe('Mumbai');
        expect(findLocation(list, 'Mumb')).toBeUndefined();
        expect(filterLocations(list, 'mum')).toEqual(['Navi Mumbai', 'Mumbai']);
        expect(filterLocations(list, '')).toEqual(list);
    });
});
