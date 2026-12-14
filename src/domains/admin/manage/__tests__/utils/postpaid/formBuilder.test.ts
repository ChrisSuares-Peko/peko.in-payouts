import { describe, expect, it } from 'vitest';

import { FormFieldDefinition } from '@components/molecular/postpaidForm/types';

import {
    EMPTY_FIELD_EDITOR,
    moveItem,
    summarizeDefinition,
    toFieldDefinition,
    toFieldEditorValues,
} from '../../../utils/postpaid/formBuilder';

const consent: FormFieldDefinition = {
    key: 'consentTerms',
    section: 'consents',
    type: 'consent',
    label: 'I agree to the',
    required: true,
    link: { text: 'Peko Postpaid terms', hrefFrom: 'config.postpaidTermsUrl' },
    reviewLabel: 'Terms',
    reviewValue: 'Agreed',
};

const select: FormFieldDefinition = {
    key: 'legalEntityType',
    section: 'company',
    type: 'select',
    label: 'Legal entity type',
    required: true,
    span: 2,
    options: [{ value: 'llp', label: 'LLP' }],
    showIf: { field: 'hasEntity', equals: 'yes' },
    pattern: '^x$',
    patternMessage: 'Only x',
    prefillFrom: 'corporate.name',
};

describe('field editor conversion', () => {
    it('round-trips a consent with its link and review wording', () => {
        expect(toFieldDefinition(toFieldEditorValues(consent))).toEqual(consent);
    });

    it('round-trips a select with options, span, condition, pattern and prefill', () => {
        expect(toFieldDefinition(toFieldEditorValues(select))).toEqual(select);
    });

    it('drops empty extras and options for types without them', () => {
        expect(
            toFieldDefinition({
                ...EMPTY_FIELD_EDITOR,
                key: ' name ',
                label: ' Name ',
                section: 'company',
                options: [{ value: 'a', label: 'A' }],
                patternMessage: 'ignored without a pattern',
            })
        ).toEqual({ key: 'name', section: 'company', type: 'text', label: 'Name', required: true });
    });
});

describe('helpers', () => {
    it('moves an item within bounds and leaves the list alone otherwise', () => {
        expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
        expect(moveItem(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'c', 'b']);
        expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
        expect(moveItem(['a', 'b'], 1, 2)).toEqual(['a', 'b']);
    });

    it('sums a definition up', () => {
        expect(
            summarizeDefinition({
                fields: [select],
                requiredDocuments: [],
                layout: {
                    sections: [{ key: 'company', step: 'business', title: 'Company' }],
                    reviewGroups: [],
                    uploadRules: { accept: ['.pdf'], maxSizeMb: 20 },
                },
            })
        ).toBe('1 field · 0 documents · 1 section');
    });
});
