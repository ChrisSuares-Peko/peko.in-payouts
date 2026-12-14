import { describe, expect, it } from 'vitest';

import { prepaidFormSchema, prepaidSchema } from '../../schema';

const mobileError = (schema: typeof prepaidSchema | typeof prepaidFormSchema, value: string) =>
    schema
        .validateAt('mobileNumber', { mobileNumber: value })
        .then(() => null)
        .catch(err => err.message as string);

describe.each([
    ['prepaidFormSchema', prepaidFormSchema],
    ['prepaidSchema', prepaidSchema],
])('%s mobileNumber', (_name, schema) => {
    it.each(['9876543210', '6000000000', '7123456789', '8820490416'])('accepts %s', async value => {
        expect(await mobileError(schema, value)).toBeNull();
    });

    it.each([
        ['a 10-digit number that does not start with 6-9', '2222222222'],
        ['a number starting with 0', '0987654321'],
        ['a 9-digit number', '987654321'],
        ['an 11-digit number', '98765432101'],
        ['a number with a country code', '+919876543210'],
    ])('rejects %s', async (_label, value) => {
        expect(await mobileError(schema, value)).toBe('Please enter a valid mobile number');
    });

    it('asks for the number when it is empty', async () => {
        expect(await mobileError(schema, '')).toBe('Please enter the mobile number');
    });
});
