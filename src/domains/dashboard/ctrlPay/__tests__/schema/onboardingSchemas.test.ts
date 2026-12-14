import { describe, expect, it } from 'vitest';

import {
    businessAddressSchema,
    constitutionSchema,
    otpSchema,
    panCheckSchema,
} from '../../schema/onboardingSchemas';

const errorOf = async (
    schema: { validate: (value: unknown) => Promise<unknown> },
    value: unknown
) =>
    schema.validate(value).then(
        () => null,
        (error: Error) => error.message
    );

const VALID = { mobile: '9820012345', pan: 'AAFCV4821K', consent: true };

describe('panCheckSchema', () => {
    it('accepts a mobile number, a well-formed PAN and consent', async () => {
        expect(await errorOf(panCheckSchema, VALID)).toBeNull();
    });

    it.each([
        ['', 'Please enter the business PAN'],
        ['AAFC4821K', 'PAN must be 5 letters, 4 digits and 1 letter'],
        ['aafcv4821k', 'PAN must be 5 letters, 4 digits and 1 letter'],
    ])('rejects the PAN "%s"', async (pan, message) => {
        expect(await errorOf(panCheckSchema, { ...VALID, pan })).toBe(message);
    });

    it.each(['ABCPE1234F', 'AAAPZ9999Z'])('rejects the individual PAN "%s"', async pan => {
        expect(await errorOf(panCheckSchema, { ...VALID, pan })).toBe(
            'Individual PANs are not accepted. Please enter the business PAN'
        );
    });

    it.each(['AAACV1234K', 'AAAFV1234K', 'AAAHV1234K', 'AAATV1234K', 'PPPCP1234P'])(
        'accepts the business PAN "%s"',
        async pan => {
            expect(await errorOf(panCheckSchema, { ...VALID, pan })).toBeNull();
        }
    );

    it('reports only the format when a malformed PAN has P as its 4th letter', async () => {
        expect(await errorOf(panCheckSchema, { ...VALID, pan: 'ABCP1234F' })).toBe(
            'PAN must be 5 letters, 4 digits and 1 letter'
        );
    });

    it('needs a 10-digit Indian mobile number', async () => {
        expect(await errorOf(panCheckSchema, { ...VALID, mobile: '' })).toBe(
            'Please enter the mobile number'
        );
        expect(await errorOf(panCheckSchema, { ...VALID, mobile: '1234567890' })).toBe(
            'Please enter a valid 10-digit mobile number'
        );
    });

    it('requires the consent to be accepted', async () => {
        expect(await errorOf(panCheckSchema, { ...VALID, consent: false })).toBe(
            'Please accept the consent to continue'
        );
    });
});

describe('constitutionSchema', () => {
    it('needs a business type to be picked', async () => {
        expect(await errorOf(constitutionSchema, { constitutionCode: 'D' })).toBeNull();
        expect(await errorOf(constitutionSchema, { constitutionCode: '' })).toBe(
            'Please select your business type'
        );
    });
});

describe('otpSchema', () => {
    it('needs exactly six digits', async () => {
        expect(await errorOf(otpSchema, { otp: '482913' })).toBeNull();
        expect(await errorOf(otpSchema, { otp: '48291' })).toBe('Code must be 6 digits');
        expect(await errorOf(otpSchema, { otp: '' })).toBe('Please enter the 6-digit code');
    });
});

describe('businessAddressSchema', () => {
    it('accepts a full address with an Indian PIN code', async () => {
        expect(
            await errorOf(businessAddressSchema, {
                address: 'Unit 402, Lower Parel, Mumbai',
                pincode: '400013',
            })
        ).toBeNull();
    });

    it('rejects a short address and a PIN code that cannot exist', async () => {
        expect(await errorOf(businessAddressSchema, { address: 'Mumbai', pincode: '400013' })).toBe(
            'Address must be at least 10 characters'
        );
        expect(
            await errorOf(businessAddressSchema, {
                address: 'Unit 402, Lower Parel, Mumbai',
                pincode: '012345',
            })
        ).toBe('Enter a valid 6-digit PIN code');
    });

    it.each([
        '',
        'https://maps.app.goo.gl/AbC123',
        'https://goo.gl/maps/xyz',
        'https://www.google.com/maps/place/Lower+Parel',
        'https://maps.google.co.in/?q=19.0,72.8',
    ])('takes "%s" as the optional Google Maps link', async googlePin => {
        expect(
            await errorOf(businessAddressSchema, {
                address: 'Unit 402, Lower Parel, Mumbai',
                pincode: '400013',
                googlePin,
            })
        ).toBeNull();
    });

    it.each([
        'http://maps.app.goo.gl/AbC123',
        'https://maps.app.goo.gl.evil.example/x',
        'https://evil.example/?u=https://maps.app.goo.gl/x',
        ' https://maps.app.goo.gl/AbC123',
    ])('refuses "%s" as a Google Maps link', async googlePin => {
        expect(
            await errorOf(businessAddressSchema, {
                address: 'Unit 402, Lower Parel, Mumbai',
                pincode: '400013',
                googlePin,
            })
        ).toBe('Please enter a valid Google Maps link');
    });
});
