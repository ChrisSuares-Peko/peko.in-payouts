import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { kybFieldsSchema } from '../../schema/kybSchema';
import type { KybFormField } from '../../types/kybTypes';
import { fieldOf } from '../fixtures/kyb';

const errorOf = async (field: KybFormField, value: string | undefined) => {
    try {
        await kybFieldsSchema([field]).validate({ [field.name]: value });
        return null;
    } catch (error) {
        return (error as Error).message;
    }
};

const MERCHANT_NAME = fieldOf('merchantName', 'Merchant Name', { maxLength: 10 });
const PAN = fieldOf(
    'businessPan',
    'Business PAN',
    { pattern: { source: '^[A-Z]{5}[0-9]{4}[A-Z]$', flags: '' } },
    'business PAN'
);
const WEBSITE = fieldOf(
    'websiteUrl',
    'Website URL',
    { required: false, pattern: { source: '^https?:\\/\\/\\S+$', flags: 'i' } },
    'website URL'
);
const DESCRIPTION = fieldOf('businessDescription', 'Business Description', {
    type: 'textarea',
    required: false,
    maxLength: 500,
});
const ENTITY_TYPE = fieldOf('businessType', 'Entity Type', {
    type: 'select',
    options: [
        { value: 'INDIVIDUAL', label: 'Individual' },
        { value: 'PRIVATE_LIMITED', label: 'Private Limited' },
    ],
});
const INCORPORATION_DATE = fieldOf('incorporationDate', 'Date of Incorporation', {
    type: 'date',
    notAfterToday: true,
});
const RENEWAL_DATE = fieldOf('renewalDate', 'Renewal Date', { type: 'date' });

describe('kybFieldsSchema', () => {
    describe('text fields', () => {
        it.each([undefined, ''])('asks for a required answer that is %o', async value => {
            expect(await errorOf(MERCHANT_NAME, value)).toBe('Please enter the merchant name');
        });

        it('lets an optional answer be left empty', async () => {
            expect(await errorOf(WEBSITE, '')).toBeNull();
            expect(await errorOf(WEBSITE, undefined)).toBeNull();
        });

        it('reports a leading space as an error instead of trimming it', async () => {
            expect(await errorOf(MERCHANT_NAME, ' Acme')).toBe(
                'Merchant name cannot start with whitespace'
            );
        });

        it('reports a run of spaces as an error', async () => {
            expect(await errorOf(MERCHANT_NAME, 'Acme  Co')).toBe(
                'Merchant name cannot contain consecutive whitespaces'
            );
        });

        it('enforces the maximum length', async () => {
            expect(await errorOf(MERCHANT_NAME, 'Acme Traders')).toBe(
                'Merchant name cannot exceed 10 characters'
            );
            expect(await errorOf(MERCHANT_NAME, 'Acme Trade')).toBeNull();
        });

        it('checks the pattern the server sends', async () => {
            expect(await errorOf(PAN, 'ABCDE1234')).toBe('Please enter a valid business PAN');
            expect(await errorOf(PAN, 'ABCDE1234F')).toBeNull();
        });

        it('applies the pattern flags the server sends', async () => {
            expect(await errorOf(WEBSITE, 'HTTPS://acme.in')).toBeNull();
            expect(await errorOf(WEBSITE, 'acme')).toBe('Please enter a valid website URL');
        });
    });

    describe('text areas', () => {
        it('allow line breaks and runs of spaces', async () => {
            expect(await errorOf(DESCRIPTION, 'We sell tea.\n\nAnd  coffee.')).toBeNull();
        });

        it('still refuse a leading space', async () => {
            expect(await errorOf(DESCRIPTION, ' We sell tea.')).toBe(
                'Business description cannot start with whitespace'
            );
        });
    });

    describe('select fields', () => {
        it('asks for a choice when none is made', async () => {
            expect(await errorOf(ENTITY_TYPE, '')).toBe('Please select an entity type');
        });

        it('accepts one of the options offered', async () => {
            expect(await errorOf(ENTITY_TYPE, 'PRIVATE_LIMITED')).toBeNull();
        });

        it('refuses a value that is not one of the options', async () => {
            expect(await errorOf(ENTITY_TYPE, 'LLP')).toBe('Please select a valid entity type');
        });
    });

    describe('date fields', () => {
        beforeEach(() => {
            vi.useFakeTimers({ toFake: ['Date'] });
            vi.setSystemTime(new Date('2026-12-09T12:00:00+05:30'));
        });

        afterEach(() => {
            vi.useRealTimers();
        });

        it('asks for a date when none is picked', async () => {
            expect(await errorOf(INCORPORATION_DATE, '')).toBe(
                'Please select the date of incorporation'
            );
        });

        it('accepts a past date and today', async () => {
            expect(await errorOf(INCORPORATION_DATE, '15/04/2020')).toBeNull();
            expect(await errorOf(INCORPORATION_DATE, '09/12/2026')).toBeNull();
        });

        it.each(['31/02/2026', '2026-04-15', '15/04/1799'])(
            'refuses %s as not a valid date',
            async value => {
                expect(await errorOf(INCORPORATION_DATE, value)).toBe(
                    'Please select a valid date of incorporation'
                );
            }
        );

        it('refuses a future date where the field asks for one that has happened', async () => {
            expect(await errorOf(INCORPORATION_DATE, '10/12/2026')).toBe(
                'Date of incorporation cannot be in the future'
            );
        });

        it('accepts a future date where the field allows one', async () => {
            expect(await errorOf(RENEWAL_DATE, '10/12/2027')).toBeNull();
        });
    });

    it('validates every field it is given and nothing else', async () => {
        const schema = kybFieldsSchema([MERCHANT_NAME, ENTITY_TYPE]);

        await expect(
            schema.validate({ merchantName: 'Acme', businessType: 'INDIVIDUAL', other: '  ' })
        ).resolves.toBeTruthy();
        await expect(schema.validate({ merchantName: 'Acme', businessType: '' })).rejects.toThrow(
            'Please select an entity type'
        );
    });
});
