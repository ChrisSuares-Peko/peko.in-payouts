import { describe, expect, it } from 'vitest';

import { restoreDocuments } from '../../utils/restoreDocuments';

describe('restoreDocuments', () => {
    it('returns the data unchanged when there are no stored documents', () => {
        const data = { businessName: 'Peko' };

        expect(restoreDocuments(data, undefined)).toBe(data);
        expect(restoreDocuments(data, [])).toBe(data);
    });

    it('re-attaches vendor-confirmed files to their field, mapping "_" back to "."', () => {
        expect(
            restoreDocuments({ businessName: 'Peko' }, [
                { docType: 'service_utilityBill', fileName: 'bill.pdf' },
                { docType: 'directors_0_panCard', fileName: 'pan.jpg' },
            ])
        ).toEqual({
            businessName: 'Peko',
            documents: {
                service: { utilityBill: 'bill.pdf' },
                directors: [{ panCard: 'pan.jpg' }],
            },
        });
    });

    it('creates an array for numeric path segments', () => {
        const restored = restoreDocuments({}, [{ docType: 'partners_1_photo', fileName: 'p.jpg' }]);

        expect(Array.isArray((restored.documents as any).partners)).toBe(true);
        expect((restored.documents as any).partners[1]).toEqual({ photo: 'p.jpg' });
    });

    it('does not overwrite a value the form already holds', () => {
        expect(
            restoreDocuments({ documents: { service: { utilityBill: 'new-bill.pdf' } } }, [
                { docType: 'service_utilityBill', fileName: 'old-bill.pdf' },
            ])
        ).toEqual({ documents: { service: { utilityBill: 'new-bill.pdf' } } });
    });

    it('ignores docs still carrying base64 (never pushed to the vendor) and docs without a type', () => {
        expect(
            restoreDocuments({}, [
                { docType: 'service_utilityBill', fileName: 'bill.pdf', fileString: 'AAA' },
                { fileName: 'orphan.pdf' },
            ])
        ).toEqual({});
    });

    it('with vendorConfirmedOnly, clears a filename the vendor never accepted', () => {
        expect(
            restoreDocuments(
                { documents: { service: { utilityBill: 'bill.pdf' } } },
                [{ docType: 'service_utilityBill', fileName: 'bill.pdf', fileString: 'AAA' }],
                true
            )
        ).toEqual({ documents: { service: { utilityBill: '' } } });
    });

    it('without vendorConfirmedOnly, keeps that filename', () => {
        expect(
            restoreDocuments({ documents: { service: { utilityBill: 'bill.pdf' } } }, [
                { docType: 'service_utilityBill', fileName: 'bill.pdf', fileString: 'AAA' },
            ])
        ).toEqual({ documents: { service: { utilityBill: 'bill.pdf' } } });
    });

    it('does not mutate the top level of the input', () => {
        const data: Record<string, unknown> = { businessName: 'Peko' };

        restoreDocuments(data, [{ docType: 'service_utilityBill', fileName: 'bill.pdf' }]);

        expect(data).toEqual({ businessName: 'Peko' });
    });
});
