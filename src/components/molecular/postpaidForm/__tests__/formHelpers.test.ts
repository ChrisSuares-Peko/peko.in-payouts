import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import {
    buildStepSchema,
    describePeriod,
    displayValueFor,
    fieldsForStep,
    fillPeriod,
    initialValuesFor,
    isFieldVisible,
    renderGroupTemplate,
} from '../formHelpers';
import { FormDefinition } from '../types';

const definition: FormDefinition = {
    fields: [
        {
            key: 'companyName',
            section: 'company',
            type: 'text',
            label: 'Company name',
            required: true,
        },
        {
            key: 'pinCode',
            section: 'company',
            type: 'text',
            label: 'PIN code',
            required: true,
            pattern: '^[1-9][0-9]{5}$',
            patternMessage: 'Enter a 6-digit PIN code',
        },
        {
            key: 'entity',
            section: 'company',
            type: 'select',
            label: 'Entity',
            options: [{ value: 'llp', label: 'LLP' }],
        },
        {
            key: 'otherEntity',
            section: 'company',
            type: 'text',
            label: 'Other entity',
            required: true,
            showIf: { field: 'entity', equals: 'other' },
        },
        {
            key: 'services',
            section: 'company',
            type: 'checkboxGroup',
            label: 'Services',
            required: true,
            options: [{ value: 'travel', label: 'Travel' }],
        },
        {
            key: 'consentTerms',
            section: 'consents',
            type: 'consent',
            label: 'I agree',
            required: true,
            reviewValue: 'Agreed',
        },
        { key: 'spend', section: 'company', type: 'amount', label: 'Spend' },
        { key: 'since', section: 'company', type: 'date', label: 'Since' },
    ],
    requiredDocuments: [],
    layout: {
        sections: [
            { key: 'company', step: 'business', title: 'Company' },
            { key: 'consents', step: 'signatory', title: 'Consents' },
        ],
        reviewGroups: [{ key: 'address', label: 'Address', template: '{line}, {city} {pin}' }],
        uploadRules: { accept: ['.pdf'], maxSizeMb: 20 },
    },
};

const errorFor = async (schema: { validate: Function }, values: unknown) => {
    try {
        await schema.validate(values, { abortEarly: true });
        return null;
    } catch (error) {
        return (error as Error).message;
    }
};

describe('describePeriod', () => {
    it('names the last six full months', () => {
        expect(describePeriod('last6Months', dayjs('2026-07-14'))).toBe('January to June 2026');
    });

    it('names the last twelve full months across a year boundary', () => {
        expect(describePeriod('last12Months', dayjs('2026-07-14'))).toBe('July 2025 to June 2026');
    });

    it('fills the placeholder in a description', () => {
        expect(fillPeriod('Statements for {period}.', 'last6Months', dayjs('2026-07-14'))).toBe(
            'Statements for January to June 2026.'
        );
        expect(fillPeriod('No placeholder', undefined)).toBe('No placeholder');
    });
});

describe('visibility and initial values', () => {
    it('hides a field until its condition is met', () => {
        const field = definition.fields[3];
        expect(isFieldVisible(field, { entity: 'llp' })).toBe(false);
        expect(isFieldVisible(field, { entity: 'other' })).toBe(true);
    });

    it('starts strings empty, groups as lists and consents unticked, keeping prefilled values', () => {
        expect(initialValuesFor(definition, { companyName: 'Acme' })).toEqual({
            companyName: 'Acme',
            pinCode: '',
            entity: '',
            otherEntity: '',
            services: [],
            consentTerms: false,
            spend: '',
            since: '',
        });
    });

    it('selects the fields of a step through its sections', () => {
        expect(fieldsForStep(definition, 'signatory').map(field => field.key)).toEqual([
            'consentTerms',
        ]);
    });
});

describe('buildStepSchema', () => {
    const valid = {
        companyName: 'Acme',
        pinCode: '560001',
        entity: 'llp',
        otherEntity: '',
        services: ['travel'],
        spend: '',
        since: '',
    };

    it('accepts a complete business step', async () => {
        expect(await errorFor(buildStepSchema(definition, 'business', valid), valid)).toBeNull();
    });

    it('requires, checks patterns and group picks', async () => {
        expect(
            await errorFor(buildStepSchema(definition, 'business', valid), {
                ...valid,
                companyName: '',
            })
        ).toBe('Company name is required');
        expect(
            await errorFor(buildStepSchema(definition, 'business', valid), {
                ...valid,
                pinCode: '5600',
            })
        ).toBe('Enter a 6-digit PIN code');
        expect(
            await errorFor(buildStepSchema(definition, 'business', valid), {
                ...valid,
                services: [],
            })
        ).toBe('Pick at least one option for Services');
    });

    it('requires a hidden field only once it becomes visible', async () => {
        const shown = { ...valid, entity: 'other' };
        expect(await errorFor(buildStepSchema(definition, 'business', valid), valid)).toBeNull();
        expect(await errorFor(buildStepSchema(definition, 'business', shown), shown)).toBe(
            'Other entity is required'
        );
    });

    it('needs a required consent ticked', async () => {
        expect(
            await errorFor(buildStepSchema(definition, 'signatory', {}), { consentTerms: false })
        ).toBe('Please tick "I agree"');
        expect(
            await errorFor(buildStepSchema(definition, 'signatory', {}), { consentTerms: true })
        ).toBeNull();
    });
});

describe('display helpers', () => {
    it('shows option labels, dates, amounts and consents for the review', () => {
        expect(displayValueFor(definition.fields[2], 'llp')).toBe('LLP');
        expect(displayValueFor(definition.fields[4], ['travel'])).toBe('Travel');
        expect(displayValueFor(definition.fields[5], true)).toBe('Agreed');
        expect(displayValueFor(definition.fields[6], '1122415')).toBe('₹ 11,22,415.00');
        expect(displayValueFor(definition.fields[7], '2026-07-14')).toBe('14 Jul 2026');
        expect(displayValueFor(definition.fields[0], '')).toBe('-');
    });

    it('fills a review group template and drops empty parts', () => {
        expect(
            renderGroupTemplate('{line}, {city} {pin}', {
                line: '12 MG Road',
                city: 'Bengaluru',
                pin: '560001',
            })
        ).toBe('12 MG Road, Bengaluru 560001');
        expect(
            renderGroupTemplate('{line}, {city} {pin}', { line: '', city: 'Bengaluru', pin: '' })
        ).toBe(', Bengaluru');
    });
});
