import { describe, expect, it } from 'vitest';

import { buildDraftData, isUploadedFile, stripFileContents } from '../../utils/draft';

describe('isUploadedFile', () => {
    it('recognises a { name, base64 } upload value', () => {
        expect(isUploadedFile({ name: 'pan.pdf', base64: 'AAA' })).toBe(true);
    });

    it.each([[null], [undefined], ['pan.pdf'], [{ name: 'pan.pdf' }], [{ base64: 'AAA' }]])(
        'rejects %j',
        value => {
            expect(isUploadedFile(value)).toBe(false);
        }
    );
});

describe('stripFileContents', () => {
    it('replaces upload values with their filename at any depth', () => {
        expect(
            stripFileContents({
                documents: {
                    service: { utilityBill: { name: 'bill.pdf', base64: 'AAA' } },
                    directors: [{ panCard: { name: 'pan.jpg', base64: 'BBB' }, photo: 'photo.jpg' }],
                },
                businessName: 'Peko Labs',
            })
        ).toEqual({
            documents: {
                service: { utilityBill: 'bill.pdf' },
                directors: [{ panCard: 'pan.jpg', photo: 'photo.jpg' }],
            },
            businessName: 'Peko Labs',
        });
    });

    it('leaves primitives untouched', () => {
        expect(stripFileContents('x')).toBe('x');
        expect(stripFileContents(5)).toBe(5);
        expect(stripFileContents(null)).toBeNull();
    });
});

describe('buildDraftData', () => {
    it('merges stored data with live values, live values winning', () => {
        expect(
            buildDraftData({ entityType: 'opc', businessName: 'Old' }, { businessName: 'New', state: 'KA' })
        ).toEqual({ entityType: 'opc', businessName: 'New', state: 'KA' });
    });

    it('drops the transient NIC search text and strips file contents', () => {
        expect(
            buildDraftData(undefined, {
                activitySearch: 'software',
                documents: { service: { utilityBill: { name: 'bill.pdf', base64: 'AAA' } } },
            })
        ).toEqual({ documents: { service: { utilityBill: 'bill.pdf' } } });
    });

    it('does not mutate the inputs', () => {
        const stored = { entityType: 'opc' };
        const values = { activitySearch: 'x', file: { name: 'a.pdf', base64: 'A' } };

        buildDraftData(stored, values);

        expect(stored).toEqual({ entityType: 'opc' });
        expect(values).toEqual({ activitySearch: 'x', file: { name: 'a.pdf', base64: 'A' } });
    });
});
