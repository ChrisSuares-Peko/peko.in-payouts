import { describe, expect, it } from 'vitest';

import { friendlyVendorError } from '../../utils/vendorErrors';

const DEFAULT_FALLBACK =
    'Something in your details was not accepted by the filing partner. Please review the highlighted step and try again.';

describe('friendlyVendorError', () => {
    it('returns the fallback for an empty error', () => {
        expect(friendlyVendorError(undefined)).toBe(DEFAULT_FALLBACK);
        expect(friendlyVendorError('   ')).toBe(DEFAULT_FALLBACK);
        expect(friendlyVendorError('', 'Custom fallback')).toBe('Custom fallback');
    });

    it.each([
        ['Cloudflare 524: A timeout occurred', /couldn.t reach the filing partner/],
        ['{"status": 502, "message": "bad gateway"}', /couldn.t reach the filing partner/],
        ['ERR011: Invalid PAN', /PAN could not be verified/],
        ['PAN verification failed', /PAN could not be verified/],
        ['ERR085 postal_code invalid', /pincode was not accepted/],
        ['Invalid occupation code', /occupation entered is not valid/],
        ['Unknown qualification', /qualification entered is not valid/],
        ['DOB format invalid', /date of birth looks invalid/],
        ['E-mail already in use', /email address was rejected/],
        ['Mobile number invalid', /mobile number was rejected/],
        ['DIN deactivated', /DIN was rejected/],
        ['Document classification failed', /document was not accepted/],
        ['NO_SUBS for this account', /couldn.t reach the filing partner/],
    ])('maps %j to an actionable message', (raw, expected) => {
        expect(friendlyVendorError(raw)).toMatch(expected);
    });

    it('surfaces the name registered on the PAN for a name mismatch', () => {
        const msg = friendlyVendorError(
            'ERR080: Name mismatch. Name on the PAN card (ASHA RAO) does not match.'
        );

        expect(msg).toMatch(/doesn.t match the PAN card/);
        expect(msg).toContain('ASHA RAO');
    });

    it('gives a generic name-mismatch message when the PAN name is not included', () => {
        expect(friendlyVendorError('Name mismatch with PAN')).toMatch(
            /doesn.t match the name on the PAN card/
        );
    });

    it('surfaces the name on an uploaded document that belongs to someone else', () => {
        const msg = friendlyVendorError('Aadhaar name (RAVI KUMAR) does not match provided details');

        expect(msg).toMatch(/uploaded document doesn.t match this person/);
        expect(msg).toContain('RAVI KUMAR');
    });

    it('gives a generic document-mismatch message for an OCR failure without a name', () => {
        expect(friendlyVendorError('OCR number check failed')).toMatch(
            /uploaded document.s details don.t match/
        );
    });

    it('keeps a person prefix so the user knows whose detail to fix', () => {
        expect(friendlyVendorError('Director John Doe — Invalid PAN')).toMatch(
            /^Director John Doe — The PAN could not be verified/
        );
    });

    it('shows an unmapped vendor message without its raw code', () => {
        expect(friendlyVendorError('ERR003: Company name already reserved')).toBe(
            'Company name already reserved'
        );
        expect(friendlyVendorError('400 - Share capital too low')).toBe('Share capital too low');
    });

    it('falls back for a bare code, a JSON blob or an oversized message', () => {
        expect(friendlyVendorError('ERR999:')).toBe(DEFAULT_FALLBACK);
        expect(friendlyVendorError('{"code":"X1"}')).toBe(DEFAULT_FALLBACK);
        expect(friendlyVendorError('x'.repeat(200))).toBe(DEFAULT_FALLBACK);
    });
});
