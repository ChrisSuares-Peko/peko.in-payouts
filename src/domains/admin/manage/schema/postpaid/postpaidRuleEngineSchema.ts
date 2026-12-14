import * as Yup from 'yup';

import { SERVICE_KEY_PATTERN } from './postpaidSettingsSchema';
import { EFFECT_META } from '../../utils/postpaid/ruleEngineForm';

const NUMBER = /^-?\d+(\.\d+)?$/;
const WHOLE = /^\d+$/;

const isNumber = (value?: string) => !!value && NUMBER.test(value);
const isWhole = (value?: string) => !!value && WHOLE.test(value);

const number = (message: string) =>
    Yup.string().required(message).test('number', message, isNumber);
const whole = (message: string) => Yup.string().required(message).test('whole', message, isWhole);

const RANGE_MESSAGE = 'Enter a minimum, a maximum, or both, with the maximum above the minimum';

const checkShape = {
    value: Yup.string().when('op', {
        is: 'equals',
        then: schema => schema.trim().required('Enter the value to match'),
    }),
    min: Yup.string().when('op', {
        is: 'between',
        then: schema =>
            schema.test('min', 'Enter the minimum as a number', value => !value || isNumber(value)),
    }),
    max: Yup.string().when('op', {
        is: 'between',
        then: schema =>
            schema
                .test('max', 'Enter the maximum as a number', value => !value || isNumber(value))
                .test('range', RANGE_MESSAGE, function checkRange(value) {
                    const { min } = this.parent as { min: string };
                    if (!value && !min) return false;
                    if (!value || !min || !isNumber(value) || !isNumber(min)) return true;
                    return Number(value) > Number(min);
                }),
    }),
};

const levelSchema = Yup.object().shape({
    ...checkShape,
    points: whole('Enter the points as a whole number'),
});

const itemSchema = Yup.object().shape({
    label: Yup.string()
        .trim()
        .required('Give the item a name')
        .max(100, 'Keep the name under 100 characters'),
    fieldKey: Yup.string().required('Pick the form field this item scores'),
    levels: Yup.array().of(levelSchema).min(1, 'Add at least one level'),
});

const tierSchema = Yup.object().shape({
    name: Yup.string()
        .trim()
        .required('Enter the tier name')
        .max(50, 'Keep the tier name under 50 characters'),
    minScore: whole('Enter the minimum score as a whole number'),
    baseLimit: number('Enter the base limit'),
});

const ruleSchema = Yup.object().shape({
    label: Yup.string()
        .trim()
        .required('Give the rule a name')
        .max(100, 'Keep the name under 100 characters'),
    fieldKey: Yup.string().required('Pick the form field this rule checks'),
    ...checkShape,
    amount: Yup.string().when('effect', {
        is: (effect: keyof typeof EFFECT_META) => EFFECT_META[effect]?.amountLabel !== null,
        then: schema =>
            schema
                .required('Enter the amount')
                .test(
                    'positive',
                    'Enter an amount above 0',
                    value => isNumber(value) && Number(value) > 0
                ),
    }),
    priority: Yup.string().test(
        'priority',
        'Enter the priority as a whole number',
        value => !!value && /^-?\d+$/.test(value)
    ),
});

const guardrailsSchema = Yup.object().shape({
    minLimit: number('Enter the minimum limit'),
    maxLimit: number('Enter the maximum limit').test(
        'above-min',
        'The maximum limit must not be below the minimum limit',
        function aboveMin(value) {
            return !value || !isNumber(value) || Number(value) >= Number(this.parent.minLimit);
        }
    ),
    maxPctOfMonthlyVolume: number('Enter the volume cap percentage').test(
        'positive',
        'The volume cap must be above 0',
        value => !value || Number(value) > 0
    ),
});

const uniqueBy =
    (message: string, pick: (row: { label?: string; name?: string }) => string) =>
    (rows?: { label?: string; name?: string }[]) => {
        const keys = (rows ?? []).map(row => pick(row).trim().toLowerCase()).filter(Boolean);
        return new Set(keys).size === keys.length;
    };

const postpaidRuleEngineSchema = Yup.object().shape({
    scorecard: Yup.array()
        .of(itemSchema)
        .min(1, 'Add at least one scorecard item')
        .test(
            'unique-labels',
            'Each item needs its own name',
            uniqueBy('label', row => row.label ?? '')
        )
        .test('unique-fields', 'Each form field can be scored by one item only', rows => {
            const keys = (rows ?? []).map(row => row.fieldKey).filter(Boolean);
            return new Set(keys).size === keys.length;
        }),
    tiers: Yup.array()
        .of(tierSchema)
        .min(1, 'Add at least one tier')
        .test('starts-at-zero', 'The lowest tier must start at a minimum score of 0', tiers =>
            (tiers ?? []).some(tier => tier.minScore === '0')
        )
        .test(
            'unique-names',
            'Each tier needs its own name',
            uniqueBy('name', row => row.name ?? '')
        ),
    rules: Yup.array()
        .of(ruleSchema)
        .test(
            'unique-labels',
            'Each rule needs its own name',
            uniqueBy('label', row => row.label ?? '')
        ),
    guardrails: guardrailsSchema,
    eligibleServices: Yup.array().of(
        Yup.string().matches(SERVICE_KEY_PATTERN, 'Pick services from the list')
    ),
});

export const createRuleEngineSchema = Yup.object().shape({
    name: Yup.string()
        .trim()
        .required('Enter a name')
        .max(100, 'Keep the name under 100 characters'),
    category: Yup.string().trim().max(50, 'Keep the category under 50 characters'),
});

export default postpaidRuleEngineSchema;
