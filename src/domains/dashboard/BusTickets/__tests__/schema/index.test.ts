import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnyObjectSchema } from 'yup';

import { contactDetailsSchema, gstSchema, gstSchemaRequired, travellerSchema } from '../../schema';

/** Returns the first validation error for `field`, or undefined when the field is valid. */
const errorFor = async (schema: AnyObjectSchema, values: Record<string, unknown>, field: string) => {
    try {
        await schema.validateAt(field, values);
        return undefined;
    } catch (err: any) {
        return err.message as string;
    }
};

const validTraveller = {
    firstName: 'Asha',
    lastName: 'Rao',
    dob: '1995-01-01',
    gender: 'Female',
    countryCode: '+91',
    phone: '9876543210',
    email: 'asha.rao@example.com',
    idType: 'Aadhaar',
    idNumber: '234567890123',
    address: 'MG Road, Bengaluru',
};

describe('travellerSchema', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-12-07T10:00:00Z'));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('accepts a fully valid traveller', async () => {
        await expect(travellerSchema.validate(validTraveller)).resolves.toBeTruthy();
    });

    // Missing (undefined) value → the "required" message.
    it.each([
        ['firstName', 'Please enter the first name'],
        ['lastName', 'Please enter the last name'],
        ['dob', 'Please select date of birth'],
        ['gender', 'Please select gender'],
        ['countryCode', 'Please select country code'],
        ['phone', 'Please enter the phone number'],
        ['email', 'Please enter the email ID'],
        ['idType', 'Please select ID type'],
        ['idNumber', 'Please enter the ID number'],
    ])('requires %s', async (field, message) => {
        expect(await errorFor(travellerSchema, { ...validTraveller, [field]: undefined }, field)).toBe(message);
    });

    // Formik holds '' for a cleared input. For fields with a min()/format rule declared before
    // required(), that rule's message wins over the "required" one.
    it.each([
        ['firstName', 'First name must be at least 2 characters'],
        ['lastName', 'Last name must be at least 2 characters'],
        ['email', 'Please enter a valid email ID'],
        ['gender', 'Please select gender'],
        ['phone', 'Please enter the phone number'],
    ])('rejects an empty %s', async (field, message) => {
        expect(await errorFor(travellerSchema, { ...validTraveller, [field]: '' }, field)).toBe(message);
    });

    it('treats a missing address as optional', async () => {
        expect(await errorFor(travellerSchema, { ...validTraveller, address: undefined }, 'address')).toBeUndefined();
    });

    // TravellerCard renders Address as optional (no isRequired) and initialises it to ''. min(3) rejects
    // '' so validateForm() reports an error and TravellerDetails refuses to proceed until the user types
    // an address. Expected behaviour: an empty address is accepted. Fails until schema/index.ts allows ''.
    it('treats an empty address as optional (as rendered by TravellerCard)', async () => {
        expect(await errorFor(travellerSchema, { ...validTraveller, address: '' }, 'address')).toBeUndefined();
    });

    it('still enforces the 3-character minimum on a filled address', async () => {
        expect(await errorFor(travellerSchema, { ...validTraveller, address: 'MG' }, 'address')).toBe(
            'Address must be at least 3 characters'
        );
    });

    describe('name whitespace rules', () => {
        it.each([
            ['A', 'First name must be at least 2 characters'],
            [' Asha', 'First name cannot start with a whitespace'],
            ['Asha ', 'First name cannot end with a whitespace'],
            ['As  ha', 'First name cannot contain consecutive whitespaces'],
        ])('rejects first name %j', async (firstName, message) => {
            expect(await errorFor(travellerSchema, { ...validTraveller, firstName }, 'firstName')).toBe(message);
        });

        it('applies the same rules to the last name', async () => {
            expect(await errorFor(travellerSchema, { ...validTraveller, lastName: ' Rao' }, 'lastName')).toBe(
                'Last name cannot start with a whitespace'
            );
        });

        it('allows a single space inside a name', async () => {
            expect(
                await errorFor(travellerSchema, { ...validTraveller, firstName: 'Mary Ann' }, 'firstName')
            ).toBeUndefined();
        });
    });

    describe('date of birth', () => {
        it('rejects a passenger younger than 3', async () => {
            expect(await errorFor(travellerSchema, { ...validTraveller, dob: '2024-12-01' }, 'dob')).toBe(
                'Passenger must be at least 3 years old'
            );
        });

        it('accepts a passenger aged 3 or more', async () => {
            expect(await errorFor(travellerSchema, { ...validTraveller, dob: '2023-11-01' }, 'dob')).toBeUndefined();
        });
    });

    describe('phone', () => {
        it('requires the number to start with 6-9', async () => {
            expect(await errorFor(travellerSchema, { ...validTraveller, phone: '5876543210' }, 'phone')).toBe(
                'Please enter a valid 10-digit phone number starting with 6, 7, 8 or 9'
            );
        });

        it.each(['987654321', '98765432101', '98765abcde'])('rejects %s as not 10 digits', async phone => {
            expect(await errorFor(travellerSchema, { ...validTraveller, phone }, 'phone')).toBe(
                'Please enter a valid 10-digit phone number'
            );
        });
    });

    describe('email', () => {
        it.each(['asha@', 'asha@example', '.asha@example.com', 'asha example@x.com'])(
            'rejects %j',
            async email => {
                expect(await errorFor(travellerSchema, { ...validTraveller, email }, 'email')).toBe(
                    'Please enter a valid email ID'
                );
            }
        );

        it('rejects a leading space with a specific message', async () => {
            expect(await errorFor(travellerSchema, { ...validTraveller, email: ' a@b.com' }, 'email')).toBe(
                'Email ID cannot start with a whitespace'
            );
        });
    });

    describe('ID number by ID type', () => {
        it.each([
            ['Aadhaar', '234567890123', '123456789012', 'Please enter a valid 12-digit aadhaar number'],
            ['PAN Card', 'ABCDE1234F', 'abcde1234f', 'Please enter a valid PAN number (e.g. ABCDE1234F)'],
            ['Passport', 'A1234567', 'AB123456', 'Please enter a valid passport number (e.g. A1234567)'],
            ['Voter ID', 'ABC1234567', 'AB12345678', 'Please enter a valid voter ID (e.g. ABC1234567)'],
            [
                'Driving License',
                'DL0120110149111',
                'DL01201101491',
                'Please enter a valid driving license number (e.g. DL0120110149111)',
            ],
        ])('%s accepts %s and rejects %s', async (idType, valid, invalid, message) => {
            expect(await errorFor(travellerSchema, { ...validTraveller, idType, idNumber: valid }, 'idNumber')).toBeUndefined();
            expect(await errorFor(travellerSchema, { ...validTraveller, idType, idNumber: invalid }, 'idNumber')).toBe(
                message
            );
        });

        it('falls back to a 3-character minimum for other ID types', async () => {
            expect(
                await errorFor(travellerSchema, { ...validTraveller, idType: 'Other', idNumber: 'AB' }, 'idNumber')
            ).toBe('Please enter a valid ID number');
            expect(
                await errorFor(travellerSchema, { ...validTraveller, idType: 'Other', idNumber: 'ABC' }, 'idNumber')
            ).toBeUndefined();
        });

        it('rejects surrounding whitespace before checking the format', async () => {
            expect(
                await errorFor(travellerSchema, { ...validTraveller, idNumber: ' 234567890123' }, 'idNumber')
            ).toBe('ID number cannot start with a whitespace');
        });
    });
});

describe('contactDetailsSchema', () => {
    const valid = { countryCode: '+91', phone: '9876543210', email: 'a@example.com' };

    it('accepts valid contact details', async () => {
        await expect(contactDetailsSchema.validate(valid)).resolves.toBeTruthy();
    });

    it('requires country code, phone and email', async () => {
        expect(await errorFor(contactDetailsSchema, { ...valid, countryCode: '' }, 'countryCode')).toBe(
            'Please select country code'
        );
        expect(await errorFor(contactDetailsSchema, { ...valid, phone: '' }, 'phone')).toBe(
            'Please enter the phone number'
        );
        expect(await errorFor(contactDetailsSchema, { ...valid, email: undefined }, 'email')).toBe(
            'Please enter the email ID'
        );
        // An empty string hits the format rule first.
        expect(await errorFor(contactDetailsSchema, { ...valid, email: '' }, 'email')).toBe(
            'Please enter a valid email ID'
        );
    });

    it('validates the phone and email formats', async () => {
        expect(await errorFor(contactDetailsSchema, { ...valid, phone: '1234567890' }, 'phone')).toBe(
            'Please enter a valid 10-digit phone number starting with 6, 7, 8 or 9'
        );
        expect(await errorFor(contactDetailsSchema, { ...valid, email: 'not-an-email' }, 'email')).toBe(
            'Please enter a valid email ID'
        );
    });
});

// Note: GSTDetails only mounts its Formik when "I have a GST Number" is ticked, and then always uses
// gstSchemaRequired — so gstSchema is never actually applied in the UI today.
describe('gstSchema (optional GST)', () => {
    it('accepts all fields missing', async () => {
        await expect(gstSchema.validate({})).resolves.toBeTruthy();
    });

    it('accepts an empty GST ID and email, but min() still rejects empty name/address', async () => {
        const empty = { gstName: '', gstId: '', gstEmail: '', gstAddress: '' };
        expect(await errorFor(gstSchema, empty, 'gstId')).toBeUndefined();
        expect(await errorFor(gstSchema, empty, 'gstEmail')).toBeUndefined();
        expect(await errorFor(gstSchema, empty, 'gstName')).toBe('Registration name must be at least 3 characters');
        expect(await errorFor(gstSchema, empty, 'gstAddress')).toBe('Address must be at least 3 characters');
    });

    it('validates fields only when filled', async () => {
        expect(await errorFor(gstSchema, { gstId: '29ABCDE1234F1Z5' }, 'gstId')).toBeUndefined();
        expect(await errorFor(gstSchema, { gstId: '29ABCDE1234F' }, 'gstId')).toBe('Please enter a valid GST number');
        expect(await errorFor(gstSchema, { gstEmail: 'bad@' }, 'gstEmail')).toBe('Please enter a valid email ID');
        expect(await errorFor(gstSchema, { gstName: 'AB' }, 'gstName')).toBe(
            'Registration name must be at least 3 characters'
        );
        expect(await errorFor(gstSchema, { gstAddress: ' Main Road' }, 'gstAddress')).toBe(
            'Address cannot start with a whitespace'
        );
    });
});

describe('gstSchemaRequired', () => {
    const valid = {
        gstName: 'Peko Pvt Ltd',
        gstId: '29ABCDE1234F1Z5',
        gstEmail: 'billing@example.com',
        gstAddress: 'Indiranagar, Bengaluru',
    };

    it('accepts complete GST details', async () => {
        await expect(gstSchemaRequired.validate(valid)).resolves.toBeTruthy();
    });

    it.each([
        ['gstName', 'Please enter the registration name'],
        ['gstId', 'Please enter the GST ID'],
        ['gstEmail', 'Please enter the email ID'],
        ['gstAddress', 'Please enter the address'],
    ])('requires %s', async (field, message) => {
        expect(await errorFor(gstSchemaRequired, { ...valid, [field]: undefined }, field)).toBe(message);
    });

    it('shows the required message for an empty GST ID and email, and min() for empty name/address', async () => {
        const empty = { gstName: '', gstId: '', gstEmail: '', gstAddress: '' };
        expect(await errorFor(gstSchemaRequired, empty, 'gstId')).toBe('Please enter the GST ID');
        expect(await errorFor(gstSchemaRequired, empty, 'gstEmail')).toBe('Please enter the email ID');
        expect(await errorFor(gstSchemaRequired, empty, 'gstName')).toBe(
            'Registration name must be at least 3 characters'
        );
        expect(await errorFor(gstSchemaRequired, empty, 'gstAddress')).toBe('Address must be at least 3 characters');
    });

    it('validates the GST number and email format', async () => {
        expect(await errorFor(gstSchemaRequired, { ...valid, gstId: 'INVALID' }, 'gstId')).toBe(
            'Please enter a valid GST number'
        );
        expect(await errorFor(gstSchemaRequired, { ...valid, gstEmail: 'billing' }, 'gstEmail')).toBe(
            'Please enter a valid email ID'
        );
    });
});
