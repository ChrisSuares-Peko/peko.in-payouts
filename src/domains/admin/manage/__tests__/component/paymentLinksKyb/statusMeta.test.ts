import { describe, expect, it } from 'vitest';

import { kybStatusMeta } from '../../../component/paymentLinksKyb/statusMeta';

describe('kybStatusMeta', () => {
    it.each([
        ['PENDING', 'Pending', 'Still uploading documents'],
        ['SUBMITTED', 'Submitted', 'Waiting for your review'],
        ['UNDER_REVIEW', 'Under Review', 'With the payment partner'],
        ['VERIFIED', 'Verified', 'Can create payment links'],
        ['REJECTED', 'Rejected', 'Waiting for the corporate'],
    ])('labels %s as %s', (status, label, caption) => {
        expect(kybStatusMeta(status)).toEqual(expect.objectContaining({ label, caption }));
    });

    it('gives every known status its own colour', () => {
        const colours = ['PENDING', 'SUBMITTED', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED'].map(
            status => kybStatusMeta(status).color
        );

        expect(new Set(colours).size).toBe(colours.length);
    });

    it('still labels a status the screen does not know yet', () => {
        expect(kybStatusMeta('ON_HOLD')).toEqual({
            label: 'On Hold',
            color: '#475569',
            bg: '#F2F4F7',
            caption: '',
        });
    });
});
