import { describe, expect, it } from 'vitest';

import { mapTripDetailsToDecks, mapTripDetailsToStops } from '../../utils/mapTripDetails';

const seat = (overrides: Record<string, string>) => ({
    name: '1',
    row: '0',
    column: '0',
    zIndex: '0',
    fare: '500.00',
    width: '1',
    length: '1',
    available: 'true',
    ladiesSeat: 'false',
    malesSeat: 'false',
    reservedForSocialDistancing: 'false',
    ...overrides,
});

const point = (overrides: Record<string, string>) => ({
    bpId: '100',
    bpName: 'Majestic',
    time: '1320',
    address: 'Near KR Market',
    ...overrides,
});

describe('mapTripDetailsToDecks', () => {
    it('splits seats into lower (zIndex 0) and upper (zIndex 1) decks', () => {
        const { lower, upper } = mapTripDetailsToDecks({
            seats: [
                seat({ name: 'L1', zIndex: '0' }),
                seat({ name: 'U1', zIndex: '1' }),
                seat({ name: 'U2', zIndex: '1', column: '1' }),
            ],
        } as any);

        const names = (deck: typeof lower) => deck.flatMap(r => Object.values(r.cols)).map(s => s.number);
        expect(names(lower)).toEqual(['L1']);
        expect(names(upper)).toEqual(['U1', 'U2']);
    });

    it('maps a seat into id, number, price and size, clamping size to at least 1', () => {
        const { lower } = mapTripDetailsToDecks({
            seats: [seat({ name: 'A5', fare: '849.50', width: '2', length: '0' })],
        } as any);

        expect(lower[0].cols[0]).toEqual({
            id: 'seat-A5-0',
            number: 'A5',
            status: 'available',
            price: 849.5,
            width: 2,
            length: 1,
        });
    });

    it.each([
        ['sold when not available', { available: 'false' }, 'sold'],
        ['sold when reserved for social distancing', { reservedForSocialDistancing: 'true' }, 'sold'],
        ['female when it is a ladies seat', { ladiesSeat: 'true' }, 'female'],
        ['male when it is a males seat', { malesSeat: 'true' }, 'male'],
        ['available otherwise', {}, 'available'],
    ])('marks a seat as %s', (_, overrides, expected) => {
        const { lower } = mapTripDetailsToDecks({ seats: [seat(overrides)] } as any);
        expect(lower[0].cols[0].status).toBe(expected);
    });

    it('treats an unavailable ladies seat as sold, not female', () => {
        const { lower } = mapTripDetailsToDecks({
            seats: [seat({ available: 'false', ladiesSeat: 'true' })],
        } as any);
        expect(lower[0].cols[0].status).toBe('sold');
    });

    it('groups seats by row and sorts rows ascending', () => {
        const { lower } = mapTripDetailsToDecks({
            seats: [
                seat({ name: 'R2C0', row: '2', column: '0' }),
                seat({ name: 'R0C0', row: '0', column: '0' }),
                seat({ name: 'R0C1', row: '0', column: '1' }),
                seat({ name: 'R1C0', row: '1', column: '0' }),
                seat({ name: 'R1C1', row: '1', column: '1' }),
                seat({ name: 'R2C1', row: '2', column: '1' }),
            ],
        } as any);

        expect(lower.map(r => r.row)).toEqual([0, 1, 2]);
        expect(lower[0].cols[0].number).toBe('R0C0');
        expect(lower[0].cols[1].number).toBe('R0C1');
    });

    it('swaps axes when "column" is clearly the front-to-back axis', () => {
        // 2 unique rows vs 4 unique columns (> 2 * 1.5) → columns become visual rows.
        const seats = ['0', '1', '2', '3'].flatMap(col => [
            seat({ name: `c${col}r0`, row: '0', column: col }),
            seat({ name: `c${col}r1`, row: '1', column: col }),
        ]);

        const { lower } = mapTripDetailsToDecks({ seats } as any);

        expect(lower.map(r => r.row)).toEqual([0, 1, 2, 3]);
        expect(lower[2].cols[0].number).toBe('c2r0');
        expect(lower[2].cols[1].number).toBe('c2r1');
    });

    it('returns empty decks when there are no seats', () => {
        expect(mapTripDetailsToDecks({ seats: [] } as any)).toEqual({ lower: [], upper: [] });
    });
});

describe('mapTripDetailsToStops', () => {
    it('maps boarding and dropping arrays into stop points with 12h times', () => {
        const { boardingPoints, dropPoints } = mapTripDetailsToStops(
            {
                boardingTimes: [
                    point({ bpId: '1', bpName: 'Majestic', time: '1320' }), // 22:00
                    point({ bpId: '2', bpName: 'Silk Board', time: '1395' }), // 23:15
                ],
                droppingTimes: [point({ bpId: '9', bpName: 'Koyambedu', time: '1620', address: 'CMBT' })], // next day 03:00
            } as any,
            '04 Jun'
        );

        expect(boardingPoints).toEqual([
            { id: '1', name: 'Majestic', time: '10:00 PM', date: '04 Jun', address: 'Near KR Market' },
            { id: '2', name: 'Silk Board', time: '11:15 PM', date: '04 Jun', address: 'Near KR Market' },
        ]);
        expect(dropPoints).toEqual([
            { id: '9', name: 'Koyambedu', time: '03:00 AM', date: '04 Jun', address: 'CMBT' },
        ]);
    });

    it('accepts a single boarding / dropping point object instead of an array', () => {
        const { boardingPoints, dropPoints } = mapTripDetailsToStops(
            { boardingTimes: point({ bpId: '5' }), droppingTimes: point({ bpId: '6' }) } as any,
            '05 Jun'
        );

        expect(boardingPoints.map(p => p.id)).toEqual(['5']);
        expect(dropPoints.map(p => p.id)).toEqual(['6']);
    });

    it.each([
        ['0', '12:00 AM'],
        ['30', '12:30 AM'],
        ['720', '12:00 PM'],
        ['780', '01:00 PM'],
        ['1439', '11:59 PM'],
        ['abc', ''],
    ])('converts %s minutes to "%s"', (time, expected) => {
        const { boardingPoints } = mapTripDetailsToStops(
            { boardingTimes: [point({ time })], droppingTimes: [] } as any,
            ''
        );
        expect(boardingPoints[0].time).toBe(expected);
    });
});
