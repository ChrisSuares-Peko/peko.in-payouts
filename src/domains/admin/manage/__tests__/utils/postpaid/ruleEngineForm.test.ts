import { describe, expect, it } from 'vitest';

import { LinkableField, RuleEngineConfig } from '../../../types/postpaid/ruleEngines';
import {
    describeCheck,
    emptyAnswersFor,
    itemMaxOf,
    keyFromLabel,
    linkedFieldsOf,
    renumberPriorities,
    toAnswers,
    toRuleEngineConfig,
    toRuleEngineFormValues,
} from '../../../utils/postpaid/ruleEngineForm';

const config: RuleEngineConfig = {
    scorecard: [
        {
            key: 'entity',
            label: 'Legal entity',
            fieldKey: 'legalEntityType',
            fieldLabel: 'Legal entity type',
            fieldType: 'select',
            active: true,
            levels: [
                { op: 'equals', value: 'privateLimited', points: 10 },
                { label: 'Partnerships', op: 'equals', value: 'llp', points: 8 },
            ],
        },
        {
            key: 'age',
            label: 'Years in business',
            fieldKey: 'incorporationDate',
            fieldLabel: 'Date of incorporation',
            fieldType: 'date',
            active: false,
            levels: [
                { op: 'between', min: null, max: 1, points: 0 },
                { op: 'between', min: 1, max: null, points: 8 },
            ],
        },
    ],
    tiers: [
        { name: 'Starter', minScore: 0, baseLimit: 5000 },
        { name: 'Growth', minScore: 60, baseLimit: 100000 },
    ],
    rules: [
        {
            key: 'minimumAge',
            label: 'Younger than six months',
            fieldKey: 'incorporationDate',
            fieldLabel: 'Date of incorporation',
            fieldType: 'date',
            op: 'between',
            min: null,
            max: 0.5,
            effect: 'decline',
            amount: null,
            priority: 10,
            active: true,
        },
        {
            key: 'soleCap',
            label: 'Sole proprietorship cap',
            fieldKey: 'legalEntityType',
            fieldLabel: 'Legal entity type',
            fieldType: 'select',
            op: 'equals',
            value: 'soleProprietorship',
            effect: 'cap',
            amount: 50000,
            priority: 30,
            active: false,
        },
    ],
    guardrails: {
        minLimit: 5000,
        maxLimit: 500000,
        maxPctOfMonthlyVolume: 150,
        volumeFieldKey: 'expectedMonthlySpend',
    },
    eligibleServices: ['tbo_airline'],
};

describe('toRuleEngineFormValues and toRuleEngineConfig', () => {
    it('round-trips a config through the form values', () => {
        const values = toRuleEngineFormValues(config);

        expect(values.scorecard[0]).toMatchObject({
            key: 'entity',
            fieldKey: 'legalEntityType',
            fieldType: 'select',
            levels: [
                {
                    label: '',
                    op: 'equals',
                    value: 'privateLimited',
                    min: '',
                    max: '',
                    points: '10',
                },
                { label: 'Partnerships', op: 'equals', value: 'llp', points: '8' },
            ],
        });
        expect(values.scorecard[1].levels[0]).toEqual({
            label: '',
            op: 'between',
            value: '',
            min: '',
            max: '1',
            points: '0',
        });
        expect(values.rules[1]).toMatchObject({
            op: 'equals',
            value: 'soleProprietorship',
            amount: '50000',
        });
        expect(values.guardrails.volumeFieldKey).toBe('expectedMonthlySpend');
        expect(values.inheritEligibleServices).toBe(false);

        expect(toRuleEngineConfig(values)).toEqual(config);
    });

    it('generates keys from labels for new items and rules and drops the amount of decline rules', () => {
        const values = toRuleEngineFormValues(config);
        values.scorecard.push({
            key: '',
            label: 'Annual net profit',
            fieldKey: 'annualNetProfit',
            fieldLabel: 'Annual net profit',
            fieldType: 'number',
            active: true,
            levels: [{ label: '', op: 'between', value: '', min: '100000', max: '', points: '10' }],
        });
        values.rules.push({
            key: '',
            label: 'Younger than six months',
            fieldKey: 'incorporationDate',
            fieldLabel: 'Date of incorporation',
            fieldType: 'date',
            op: 'between',
            value: '',
            min: '',
            max: '0.5',
            effect: 'review',
            amount: '99',
            priority: '40',
            active: true,
        });

        const built = toRuleEngineConfig(values);

        expect(built.scorecard[2]).toEqual({
            key: 'annualNetProfit',
            label: 'Annual net profit',
            fieldKey: 'annualNetProfit',
            fieldLabel: 'Annual net profit',
            fieldType: 'number',
            active: true,
            levels: [{ op: 'between', min: 100000, max: null, points: 10 }],
        });
        expect(built.rules[2]).toMatchObject({
            key: 'youngerThanSixMonths',
            effect: 'review',
            amount: null,
        });
    });

    it('omits the eligible services when they are inherited and nulls an empty volume field', () => {
        const values = toRuleEngineFormValues({ ...config, eligibleServices: undefined });
        values.guardrails.volumeFieldKey = '';

        const built = toRuleEngineConfig(values);

        expect(built).not.toHaveProperty('eligibleServices');
        expect(built.guardrails.volumeFieldKey).toBeNull();
    });
});

describe('helpers', () => {
    it('splits the 100 points between the active items', () => {
        expect(itemMaxOf([{ active: true }, { active: true }, { active: false }])).toBe(50);
        expect(itemMaxOf([{ active: true }, { active: true }, { active: true }])).toBe(33.33);
        expect(itemMaxOf([])).toBe(0);
    });

    it('builds camelCase keys and avoids the taken ones', () => {
        expect(keyFromLabel('Annual net profit')).toBe('annualNetProfit');
        expect(
            keyFromLabel('Younger than six months', [
                'youngerThanSixMonths',
                'youngerThanSixMonths2',
            ])
        ).toBe('youngerThanSixMonths3');
        expect(keyFromLabel('Annual net profit', ['annualNetProfit'])).toBe('annualNetProfit2');
        expect(keyFromLabel('  ')).toBe('item');
        expect(keyFromLabel('2 years')).toBe('item2Years');
    });

    it('renumbers rule priorities in steps of ten after a drag', () => {
        const values = toRuleEngineFormValues(config);
        const [first, second] = values.rules;

        expect(renumberPriorities([second, first]).map(rule => [rule.key, rule.priority])).toEqual([
            ['soleCap', '10'],
            ['minimumAge', '20'],
        ]);
    });

    it('lists the rules in priority order whatever the stored order', () => {
        const shuffled = { ...config, rules: [config.rules[1], config.rules[0]] };

        expect(toRuleEngineFormValues(shuffled).rules.map(rule => rule.key)).toEqual([
            'minimumAge',
            'soleCap',
        ]);
    });

    it('describes a check in words', () => {
        expect(describeCheck({ op: 'equals', value: 'llp' })).toBe('equals llp');
        expect(describeCheck({ op: 'between', min: null, max: 1 })).toBe('below 1');
        expect(describeCheck({ op: 'between', min: 7, max: null })).toBe('7 and above');
        expect(describeCheck({ op: 'between', min: 1, max: 3 })).toBe('1 to 3');
    });
});

describe('test answers', () => {
    const fields: LinkableField[] = [
        {
            key: 'legalEntityType',
            label: 'Legal entity type',
            type: 'select',
            section: 'company',
            options: [{ value: 'llp', label: 'LLP' }],
        },
        { key: 'expectedMonthlySpend', label: 'Expected spend', type: 'amount', section: 'about' },
        { key: 'unused', label: 'Unused', type: 'text', section: 'about' },
    ];

    it('lists every linked field once, with a fallback for fields missing from the form', () => {
        const linked = linkedFieldsOf(config, fields);

        expect(linked.map(field => field.key)).toEqual([
            'legalEntityType',
            'incorporationDate',
            'expectedMonthlySpend',
        ]);
        expect(linked[0].options).toHaveLength(1);
        expect(linked[1]).toEqual({
            key: 'incorporationDate',
            label: 'Date of incorporation',
            type: 'date',
            section: 'linked',
        });
    });

    it('starts the answers empty per type and drops blanks when sending', () => {
        const linked: LinkableField[] = [
            ...fields,
            { key: 'services', label: 'Services', type: 'checkboxGroup', section: 'about' },
            { key: 'consent', label: 'Consent', type: 'consent', section: 'about' },
        ];

        const empty = emptyAnswersFor(linked);
        expect(empty).toEqual({
            legalEntityType: '',
            expectedMonthlySpend: '',
            unused: '',
            services: [],
            consent: false,
        });
        expect(
            toAnswers({ ...empty, legalEntityType: 'llp', expectedMonthlySpend: '30000' })
        ).toEqual({
            legalEntityType: 'llp',
            expectedMonthlySpend: '30000',
            consent: false,
        });
    });
});
