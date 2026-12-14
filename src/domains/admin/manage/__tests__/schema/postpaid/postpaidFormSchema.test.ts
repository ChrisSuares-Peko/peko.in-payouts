import { describe, expect, it } from 'vitest';

import { FormDefinition } from '@components/molecular/postpaidForm/types';

import postpaidFormSchema, { fieldEditorSchema } from '../../../schema/postpaid/postpaidFormSchema';
import { EMPTY_FIELD_EDITOR } from '../../../utils/postpaid/formBuilder';

const valid: FormDefinition = {
    fields: [
        {
            key: 'companyName',
            section: 'company',
            type: 'text',
            label: 'Company name',
            required: true,
        },
        {
            key: 'entity',
            section: 'company',
            type: 'select',
            label: 'Entity',
            options: [{ value: 'llp', label: 'LLP' }],
        },
    ],
    requiredDocuments: [{ documentType: 'pan', step: 'documents', label: 'PAN', required: true }],
    layout: {
        sections: [{ key: 'company', step: 'business', title: 'Company' }],
        reviewGroups: [{ key: 'address', label: 'Address', template: '{line}, {city}' }],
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

describe('postpaidFormSchema', () => {
    it('accepts a complete definition', async () => {
        expect(await errorFor(postpaidFormSchema, valid)).toBeNull();
    });

    it.each([
        ['no fields', { fields: [] }, /at least one field/],
        [
            'a field in an unknown section',
            { fields: [{ ...valid.fields[0], section: 'ghost' }] },
            /section that exists/,
        ],
        [
            'two fields with the same key',
            { fields: [valid.fields[0], { ...valid.fields[0], label: 'Again' }] },
            /field key/,
        ],
        [
            'a document without a label',
            { requiredDocuments: [{ documentType: 'pan', step: 'documents', label: '' }] },
            /document label/,
        ],
        [
            'two documents with the same key',
            { requiredDocuments: [valid.requiredDocuments[0], valid.requiredDocuments[0]] },
            /document key/,
        ],
        ['no sections', { layout: { ...valid.layout, sections: [] } }, /at least one section/],
        [
            'a section key with a space',
            {
                layout: {
                    ...valid.layout,
                    sections: [{ key: 'my section', step: 'business', title: 'X' }],
                },
            },
            /letters and numbers/,
        ],
        [
            'a group without a template',
            { layout: { ...valid.layout, reviewGroups: [{ key: 'g', label: 'G', template: '' }] } },
            /template/,
        ],
        [
            'an extension without a dot',
            { layout: { ...valid.layout, uploadRules: { accept: ['pdf'], maxSizeMb: 20 } } },
            /\.pdf/,
        ],
        [
            'an upload size above 20 MB',
            { layout: { ...valid.layout, uploadRules: { accept: ['.pdf'], maxSizeMb: 25 } } },
            /At most 20/,
        ],
    ])('rejects %s', async (_label, overrides, pattern) => {
        expect(await errorFor(postpaidFormSchema, { ...valid, ...overrides })).toMatch(pattern);
    });
});

describe('fieldEditorSchema', () => {
    const base = {
        ...EMPTY_FIELD_EDITOR,
        key: 'companyName',
        label: 'Company name',
        section: 'company',
    };

    it('accepts a text field and a dropdown with options', async () => {
        expect(await errorFor(fieldEditorSchema, base)).toBeNull();
        expect(
            await errorFor(fieldEditorSchema, {
                ...base,
                type: 'select',
                options: [{ value: 'a', label: 'A' }],
            })
        ).toBeNull();
    });

    it.each([
        ['a key with a dash', { key: 'company-name' }, /letters and numbers/],
        ['a dropdown without options', { type: 'select', options: [] }, /at least one option/],
        [
            'duplicate option values',
            {
                type: 'radio',
                options: [
                    { value: 'a', label: 'A' },
                    { value: 'a', label: 'B' },
                ],
            },
            /only once/,
        ],
        ['a broken pattern', { pattern: '[' }, /regular expression/],
        [
            'a condition without a value',
            { showIfField: 'other', showIfEquals: '' },
            /value the other field/,
        ],
    ])('rejects %s', async (_label, overrides, pattern) => {
        expect(await errorFor(fieldEditorSchema, { ...base, ...overrides })).toMatch(pattern);
    });
});
