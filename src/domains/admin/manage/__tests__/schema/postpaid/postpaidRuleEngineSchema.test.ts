import { describe, expect, it } from 'vitest';

import postpaidRuleEngineSchema, {
    createRuleEngineSchema,
} from '../../../schema/postpaid/postpaidRuleEngineSchema';
import { RuleEngineFormValues } from '../../../types/postpaid/ruleEngines';

const valid: RuleEngineFormValues = {
    scorecard: [
        {
            key: 'entity',
            label: 'Legal entity',
            fieldKey: 'legalEntityType',
            fieldLabel: 'Legal entity type',
            fieldType: 'select',
            active: true,
            levels: [
                {
                    label: '',
                    op: 'equals',
                    value: 'privateLimited',
                    min: '',
                    max: '',
                    points: '10',
                },
                { label: '', op: 'between', value: '', min: '1', max: '', points: '8' },
            ],
        },
    ],
    tiers: [
        { name: 'Starter', minScore: '0', baseLimit: '5000' },
        { name: 'Growth', minScore: '60', baseLimit: '100000' },
    ],
    rules: [
        {
            key: 'minimumAge',
            label: 'Younger than six months',
            fieldKey: 'incorporationDate',
            fieldLabel: 'Date of incorporation',
            fieldType: 'date',
            op: 'between',
            value: '',
            min: '',
            max: '0.5',
            effect: 'decline',
            amount: '',
            priority: '10',
            active: true,
        },
        {
            key: 'cap',
            label: 'Sole cap',
            fieldKey: 'legalEntityType',
            fieldLabel: 'Legal entity type',
            fieldType: 'select',
            op: 'equals',
            value: 'soleProprietorship',
            min: '',
            max: '',
            effect: 'cap',
            amount: '50000',
            priority: '30',
            active: true,
        },
    ],
    guardrails: {
        minLimit: '5000',
        maxLimit: '500000',
        maxPctOfMonthlyVolume: '150',
        volumeFieldKey: '',
    },
    inheritEligibleServices: true,
    eligibleServices: [],
};

const errorOf = (values: unknown) => {
    try {
        postpaidRuleEngineSchema.validateSync(values, { abortEarly: true });
        return undefined;
    } catch (error) {
        return (error as Error).message;
    }
};

const withItem = (over: Partial<RuleEngineFormValues['scorecard'][number]>) => ({
    ...valid,
    scorecard: [{ ...valid.scorecard[0], ...over }],
});

const withLevel = (over: Partial<RuleEngineFormValues['scorecard'][number]['levels'][number]>) =>
    withItem({ levels: [{ ...valid.scorecard[0].levels[0], ...over }] });

const withRule = (over: Partial<RuleEngineFormValues['rules'][number]>) => ({
    ...valid,
    rules: [{ ...valid.rules[1], ...over }],
});

describe('postpaidRuleEngineSchema', () => {
    it('accepts a complete engine', () => {
        expect(errorOf(valid)).toBeUndefined();
    });

    it.each([
        ['an item without a name', withItem({ label: ' ' }), 'Give the item a name'],
        [
            'an item without a field',
            withItem({ fieldKey: '' }),
            'Pick the form field this item scores',
        ],
        ['an item without levels', withItem({ levels: [] }), 'Add at least one level'],
        ['an equals level without a value', withLevel({ value: '' }), 'Enter the value to match'],
        [
            'a between level without bounds',
            withLevel({ op: 'between', min: '', max: '' }),
            'Enter a minimum, a maximum, or both, with the maximum above the minimum',
        ],
        [
            'a between level with max below min',
            withLevel({ op: 'between', min: '10', max: '5' }),
            'Enter a minimum, a maximum, or both, with the maximum above the minimum',
        ],
        [
            'a level with decimal points',
            withLevel({ points: '1.5' }),
            'Enter the points as a whole number',
        ],
        ['no items at all', { ...valid, scorecard: [] }, 'Add at least one scorecard item'],
        [
            'two items on one field',
            {
                ...valid,
                scorecard: [valid.scorecard[0], { ...valid.scorecard[0], label: 'Again' }],
            },
            'Each form field can be scored by one item only',
        ],
        [
            'tiers not starting at 0',
            { ...valid, tiers: [{ name: 'Only', minScore: '10', baseLimit: '1' }] },
            'The lowest tier must start at a minimum score of 0',
        ],
        [
            'duplicate tier names',
            {
                ...valid,
                tiers: [...valid.tiers, { name: 'starter', minScore: '5', baseLimit: '1' }],
            },
            'Each tier needs its own name',
        ],
        ['a rule without a name', withRule({ label: '' }), 'Give the rule a name'],
        [
            'a rule without a field',
            withRule({ fieldKey: '' }),
            'Pick the form field this rule checks',
        ],
        ['a cap rule without an amount', withRule({ amount: '' }), 'Enter the amount'],
        [
            'a multiply rule with a zero amount',
            withRule({ effect: 'multiply', amount: '0' }),
            'Enter an amount above 0',
        ],
        [
            'a rule with a decimal priority',
            withRule({ priority: '1.5' }),
            'Enter the priority as a whole number',
        ],
        [
            'a max limit below the min limit',
            { ...valid, guardrails: { ...valid.guardrails, maxLimit: '100' } },
            'The maximum limit must not be below the minimum limit',
        ],
        [
            'a zero volume cap',
            { ...valid, guardrails: { ...valid.guardrails, maxPctOfMonthlyVolume: '0' } },
            'The volume cap must be above 0',
        ],
    ])('rejects %s', (_label, values, message) => {
        expect(errorOf(values)).toBe(message);
    });

    it('lets a decline rule go without an amount', () => {
        expect(errorOf({ ...valid, rules: [valid.rules[0]] })).toBeUndefined();
    });
});

describe('createRuleEngineSchema', () => {
    it('needs a name and caps the lengths', () => {
        expect(createRuleEngineSchema.isValidSync({ name: 'Default', category: '' })).toBe(true);
        expect(createRuleEngineSchema.isValidSync({ name: '', category: '' })).toBe(false);
        expect(createRuleEngineSchema.isValidSync({ name: 'x'.repeat(101), category: '' })).toBe(
            false
        );
    });
});
