import { describe, expect, it } from 'vitest';

import {
    buildAddressSchema,
    calculateInternationalShipmentSchema,
    calculateShipmentSchema,
    getShipmentDetailsSchema,
    shipmentDetailsSchema,
} from '../../schema';

type Err = { path: string; message: string };

const errorsOf = async (schema: any, values: unknown): Promise<Err[]> => {
    try {
        await schema.validate(values, { abortEarly: false });
        return [];
    } catch (err: any) {
        return (err.inner ?? []).map((e: any) => ({ path: e.path ?? '', message: e.message }));
    }
};
const messagesAt = async (schema: any, values: unknown, path: string) =>
    (await errorsOf(schema, values)).filter(e => e.path === path).map(e => e.message);

describe('calculateShipmentSchema (domestic rate calculator)', () => {
    const valid = {
        originAddressKey: 'a1',
        destinationAddressKey: 'a2',
        originPostCode: '560001',
        destinationPostCode: '110001',
        weight: 0.5,
        length: 10,
        width: 10,
        height: 10,
    };

    it('accepts a complete shipment at the minimum chargeable weight', async () => {
        expect(await errorsOf(calculateShipmentSchema, valid)).toEqual([]);
    });

    it('requires both addresses', async () => {
        expect(
            await errorsOf(calculateShipmentSchema, {
                ...valid,
                originAddressKey: undefined,
                destinationAddressKey: '',
            })
        ).toEqual(
            expect.arrayContaining([
                { path: 'originAddressKey', message: 'Please select origin address' },
                { path: 'destinationAddressKey', message: 'Please select destination address' },
            ])
        );
    });

    it.each(['012345', '12345', '1234567', 'abcdef'])('rejects the PIN code %s', async pin => {
        expect(await messagesAt(calculateShipmentSchema, { ...valid, originPostCode: pin }, 'originPostCode')).toEqual(
            ['Please enter a valid 6-digit PIN code']
        );
        expect(
            await messagesAt(calculateShipmentSchema, { ...valid, destinationPostCode: pin }, 'destinationPostCode')
        ).toEqual(['Please enter a valid 6-digit PIN code']);
    });

    it('rejects a weight below 0.5 kg', async () => {
        expect(await messagesAt(calculateShipmentSchema, { ...valid, weight: 0.4 }, 'weight')).toEqual([
            'Minimum chargeable wt is 0.5 kg',
        ]);
    });

    it.each(['length', 'width', 'height'] as const)('rejects a %s below 0.5 cm', async dim => {
        expect(await messagesAt(calculateShipmentSchema, { ...valid, [dim]: 0.1 }, dim)).toEqual([
            'Value should be greater than 0.50 cm',
        ]);
    });

    it('gives a type error for a non-numeric dimension and a required error when missing', async () => {
        expect(await messagesAt(calculateShipmentSchema, { ...valid, weight: 'abc' }, 'weight')).toEqual([
            'Please enter a valid weight',
        ]);
        expect(await messagesAt(calculateShipmentSchema, { ...valid, height: undefined }, 'height')).toEqual([
            'Please enter height',
        ]);
    });

    it('does not ask for a destination country on domestic shipments', async () => {
        expect((await errorsOf(calculateShipmentSchema, valid)).map(e => e.path)).not.toContain(
            'destinationCountryCode'
        );
    });
});

describe('calculateInternationalShipmentSchema', () => {
    const valid = {
        originAddressKey: 'a1',
        destinationAddressKey: 'a2',
        originPostCode: '560001',
        destinationCountryCode: 'US',
        weight: 1,
        length: 10,
        width: 10,
        height: 10,
    };

    it('accepts a shipment with a destination country and no Indian destination PIN', async () => {
        expect(await errorsOf(calculateInternationalShipmentSchema, valid)).toEqual([]);
    });

    it('requires the destination country', async () => {
        expect(
            await messagesAt(
                calculateInternationalShipmentSchema,
                { ...valid, destinationCountryCode: '' },
                'destinationCountryCode'
            )
        ).toEqual(['Please select a destination country']);
    });

    it('still validates the Indian origin PIN code', async () => {
        expect(
            await messagesAt(calculateInternationalShipmentSchema, { ...valid, originPostCode: '000000' }, 'originPostCode')
        ).toEqual(['Please enter a valid 6-digit PIN code']);
    });
});

describe('getShipmentDetailsSchema (package + contact details)', () => {
    const item = { name: 'Books', price: 500, quantity: 2 };
    const valid = {
        senderEmail: 'sender@example.com',
        receiverEmail: 'receiver@example.com',
        consentAgreed: true,
        items: [item],
    };

    it('accepts a valid domestic shipment without HSN codes', async () => {
        expect(await errorsOf(shipmentDetailsSchema, valid)).toEqual([]);
        expect(await errorsOf(getShipmentDetailsSchema(false), valid)).toEqual([]);
    });

    it('requires consent to the terms', async () => {
        expect(await messagesAt(shipmentDetailsSchema, { ...valid, consentAgreed: false }, 'consentAgreed')).toEqual([
            'You must agree to the terms before proceeding',
        ]);
    });

    it('validates sender and receiver emails', async () => {
        expect(
            await errorsOf(shipmentDetailsSchema, { ...valid, senderEmail: 'nope', receiverEmail: undefined })
        ).toEqual(
            expect.arrayContaining([
                { path: 'senderEmail', message: 'Please enter a valid sender email address' },
                { path: 'receiverEmail', message: 'Please enter receiver email address' },
            ])
        );
    });

    it('requires at least one item', async () => {
        expect(await messagesAt(shipmentDetailsSchema, { ...valid, items: [] }, 'items')).toEqual([
            'Please add at least one item',
        ]);
    });

    it.each([
        [' Books', 'Package content cannot start or end with a blank space'],
        ['Books ', 'Package content cannot start or end with a blank space'],
        ['Old  books', 'Package content cannot contain consecutive blank spaces'],
        ['a-b', 'Package content must contain at least 3 letters or numbers'],
        ['ab', 'Package content must be at least 3 characters'],
    ])('rejects the package content %j', async (name, message) => {
        expect(await messagesAt(shipmentDetailsSchema, { ...valid, items: [{ ...item, name }] }, 'items[0].name')).toContain(
            message
        );
    });

    it('accepts content with punctuation as long as it has 3 alphanumerics', async () => {
        expect(
            await messagesAt(shipmentDetailsSchema, { ...valid, items: [{ ...item, name: 'A4 paper, 2x' }] }, 'items[0].name')
        ).toEqual([]);
    });

    it('requires a positive package value', async () => {
        expect(await messagesAt(shipmentDetailsSchema, { ...valid, items: [{ ...item, price: 0 }] }, 'items[0].price')).toEqual([
            'Package value must be greater than zero',
        ]);
        expect(
            await messagesAt(shipmentDetailsSchema, { ...valid, items: [{ ...item, price: 'x' }] }, 'items[0].price')
        ).toEqual(['package value must be a valid number']);
    });

    it('requires a positive whole-number quantity', async () => {
        expect(
            await messagesAt(shipmentDetailsSchema, { ...valid, items: [{ ...item, quantity: 1.5 }] }, 'items[0].quantity')
        ).toEqual(['Package quantity must be a whole number']);
        expect(
            await messagesAt(shipmentDetailsSchema, { ...valid, items: [{ ...item, quantity: -1 }] }, 'items[0].quantity')
        ).toEqual(['Package quantity must be greater than zero']);
    });

    it('requires a numeric HSN code only for international shipments', async () => {
        const intl = getShipmentDetailsSchema(true);

        expect(await messagesAt(intl, valid, 'items[0].hsn')).toEqual(['Please enter the HSN code']);
        expect(await messagesAt(intl, { ...valid, items: [{ ...item, hsn: '49AB' }] }, 'items[0].hsn')).toEqual([
            'HSN code must contain only digits',
        ]);
        expect(await errorsOf(intl, { ...valid, items: [{ ...item, hsn: '4901' }] })).toEqual([]);
    });
});

describe('buildAddressSchema (address book entry)', () => {
    const valid = {
        name: 'Asha Rao',
        phone: '9876543210',
        email: 'asha@example.com',
        pinCode: '560001',
        addressLine1: '12 MG Road, Indiranagar',
        addressLine2: 'Near Metro',
        city: 'Bengaluru',
        state: 'Karnataka',
    };
    const domestic = buildAddressSchema(false);
    const intl = buildAddressSchema(true);

    it('accepts a complete domestic address', async () => {
        expect(await errorsOf(domestic, valid)).toEqual([]);
    });

    it('accepts an address without the optional line 2 (left empty in the form)', async () => {
        // AddressFormContent initialises addressLine2 to '' and shows it as optional.
        expect(await messagesAt(domestic, { ...valid, addressLine2: '' }, 'addressLine2')).toEqual([]);
        expect(await messagesAt(domestic, { ...valid, addressLine2: undefined }, 'addressLine2')).toEqual([]);
    });

    it('validates the full name length and surrounding whitespace', async () => {
        expect(await messagesAt(domestic, { ...valid, name: 'Al' }, 'name')).toEqual([
            'Full name must be at least 3 characters',
        ]);
        expect(await messagesAt(domestic, { ...valid, name: 'A'.repeat(51) }, 'name')).toEqual([
            'Full name must not exceed 50 characters',
        ]);
        expect(await messagesAt(domestic, { ...valid, name: ' Asha' }, 'name')).toEqual([
            'Full name cannot start or end with whitespace',
        ]);
    });

    it('needs a 10-digit mobile for domestic and 7–15 digits for international', async () => {
        expect(await messagesAt(domestic, { ...valid, phone: '12345678' }, 'phone')).toEqual([
            'Please enter a valid 10-digit mobile number',
        ]);
        expect(await messagesAt(intl, { ...valid, phone: '12345678' }, 'phone')).toEqual([]);
        expect(await messagesAt(intl, { ...valid, phone: '123456' }, 'phone')).toEqual([
            expect.stringMatching(/7.15 digits/),
        ]);
    });

    it('needs a 6-digit Indian PIN domestically but any postal code internationally', async () => {
        expect(await messagesAt(domestic, { ...valid, pinCode: 'SW1A 1AA' }, 'pinCode')).toEqual([
            'Pincode must be a 6-digit number',
        ]);
        expect(await messagesAt(intl, { ...valid, pinCode: 'SW1A 1AA' }, 'pinCode')).toEqual([]);
        expect(await messagesAt(intl, { ...valid, pinCode: '' }, 'pinCode')).toEqual(['Please enter the PIN code']);
    });

    it('requires address line 1 to include a house / flat / road number', async () => {
        expect(await messagesAt(domestic, { ...valid, addressLine1: 'MG Road, Indiranagar' }, 'addressLine1')).toEqual([
            'Address line 1 must include a house / flat / road number',
        ]);
    });

    it('enforces address line 1 length and whitespace', async () => {
        expect(await messagesAt(domestic, { ...valid, addressLine1: '12 Road' }, 'addressLine1')).toEqual([
            'Address line 1 must be at least 10 characters',
        ]);
        expect(await messagesAt(domestic, { ...valid, addressLine1: `12 ${'a'.repeat(100)}` }, 'addressLine1')).toEqual([
            'Address line 1 must not exceed 100 characters',
        ]);
        expect(await messagesAt(domestic, { ...valid, addressLine1: '12 MG Road, Indiranagar ' }, 'addressLine1')).toEqual([
            'Address line 1 cannot start or end with blank space',
        ]);
    });

    it('rejects an invalid email and requires the state', async () => {
        const errors = await errorsOf(domestic, { ...valid, email: 'asha@', state: '' });

        expect(errors.filter(e => e.path === 'email').map(e => e.message)).toContain('Please enter the valid email ID');
        expect(errors).toContainEqual({ path: 'state', message: 'Please select the state' });
    });
});
