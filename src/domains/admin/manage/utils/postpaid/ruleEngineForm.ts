import { FormFieldType, FormValues } from '@components/molecular/postpaidForm/types';

import {
    AssessmentDecision,
    EngineRule,
    LevelCheck,
    LevelFormValues,
    LevelOp,
    LinkableField,
    RuleEffect,
    RuleEngineAnswers,
    RuleEngineConfig,
    RuleEngineFormValues,
    RuleEngineSection,
    RuleFormValues,
    ScorecardItem,
    ScorecardItemFormValues,
    ScorecardLevel,
} from '../../types/postpaid/ruleEngines';

export const MAX_SCORE = 100;

export const DECISION_META: Record<
    AssessmentDecision,
    { label: string; tone: 'success' | 'warning' | 'neutral'; hint: string }
> = {
    autoApproved: {
        label: 'Within your limit',
        tone: 'success',
        hint: 'The ops admin can approve this directly.',
    },
    needsApproval: {
        label: 'Needs second approval',
        tone: 'warning',
        hint: 'Approving sends it to another admin under Postpaid Approvals.',
    },
    declined: {
        label: 'Declined by a rule',
        tone: 'neutral',
        hint: 'A rule declined this application. It can only be rejected.',
    },
};

export const OP_META: Record<LevelOp, { label: string; hint: string }> = {
    equals: { label: 'Equals', hint: 'Matches one answer or option' },
    between: { label: 'Between', hint: 'Leave one side empty for less than or at least' },
};

export const OP_OPTIONS = (Object.keys(OP_META) as LevelOp[]).map(value => ({
    value,
    label: OP_META[value].label,
}));

export const EFFECT_META: Record<
    RuleEffect,
    { label: string; description: string; amountLabel: string | null }
> = {
    decline: { label: 'Decline', description: 'Declines the application.', amountLabel: null },
    cap: {
        label: 'Cap the limit',
        description: 'Keeps the limit at or below an amount.',
        amountLabel: 'Cap (₹)',
    },
    multiply: {
        label: 'Multiply the limit',
        description: 'Multiplies the limit by a factor.',
        amountLabel: 'Multiplier',
    },
    review: {
        label: 'Needs second approval',
        description: 'Sends the approval to a second admin.',
        amountLabel: null,
    },
};

export const EFFECT_OPTIONS = (Object.keys(EFFECT_META) as RuleEffect[]).map(value => ({
    value,
    label: EFFECT_META[value].label,
}));

export const SECTION_META: Record<RuleEngineSection, { label: string; hint: string }> = {
    scorecard: { label: 'Scorecard', hint: 'Items linked to form fields' },
    tiers: { label: 'Tiers', hint: 'Score bands and base limits' },
    rules: { label: 'Rules', hint: 'Decline, cap, uplift, review' },
    guardrails: { label: 'Guardrails', hint: 'Limit floor and ceilings' },
    services: { label: 'Eligible services', hint: 'Where Postpaid can pay' },
    test: { label: 'Test', hint: 'Try sample answers' },
    publish: { label: 'Publish', hint: 'Make the draft live' },
};

export type ConfigSection = Exclude<RuleEngineSection, 'test' | 'publish'>;

export const CONFIG_SECTIONS: ConfigSection[] = [
    'scorecard',
    'tiers',
    'rules',
    'guardrails',
    'services',
];

export const NUMERIC_FIELD_TYPES: FormFieldType[] = ['amount', 'number'];

export const FIELD_TYPE_LABELS: Record<FormFieldType, string> = {
    text: 'Text',
    textarea: 'Long text',
    select: 'Dropdown',
    date: 'Date',
    amount: 'Amount (₹)',
    number: 'Number',
    radio: 'Single choice',
    checkboxGroup: 'Multiple choice',
    email: 'Email',
    phone: 'Mobile number',
    consent: 'Consent checkbox',
};

export const compareHint = (fieldType: FormFieldType | ''): string => {
    if (fieldType === 'date') return 'Between compares the years since the date.';
    if (fieldType === 'checkboxGroup') {
        return 'Equals matches when the option is ticked; between compares how many are ticked.';
    }
    if (fieldType === 'consent') return 'Equals true when ticked, false when not.';
    if (NUMERIC_FIELD_TYPES.includes(fieldType as FormFieldType)) {
        return 'Between compares the number entered.';
    }
    return 'Equals matches the chosen option.';
};

const text = (value: number | string | boolean | null | undefined) =>
    value === null || value === undefined ? '' : String(value);

const number = (value: string) => (value.trim() === '' ? null : Number(value));

export const itemMaxOf = (items: { active: boolean }[]) => {
    const active = items.filter(item => item.active).length;
    return active ? Math.round((MAX_SCORE / active) * 100) / 100 : 0;
};

export const keyFromLabel = (label: string, taken: string[] = []) => {
    const words = label
        .replace(/[^a-zA-Z0-9 ]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    const base =
        words.length === 0
            ? 'item'
            : words
                  .map((word, index) =>
                      index === 0
                          ? word.toLowerCase()
                          : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
                  )
                  .join('');
    const key = /^[a-zA-Z]/.test(base) ? base : `item${base}`;
    if (!taken.includes(key)) return key;
    let suffix = 2;
    while (taken.includes(`${key}${suffix}`)) suffix += 1;
    return `${key}${suffix}`;
};

export const emptyLevel = (): LevelFormValues => ({
    label: '',
    op: 'equals',
    value: '',
    min: '',
    max: '',
    points: '',
});

export const emptyItem = (): ScorecardItemFormValues => ({
    key: '',
    label: '',
    fieldKey: '',
    fieldLabel: '',
    fieldType: '',
    active: true,
    levels: [emptyLevel()],
});

export const emptyTier = () => ({ name: '', minScore: '', baseLimit: '' });

export const emptyRule = (priority: number): RuleFormValues => ({
    key: '',
    label: '',
    fieldKey: '',
    fieldLabel: '',
    fieldType: '',
    op: 'equals',
    value: '',
    min: '',
    max: '',
    effect: 'decline',
    amount: '',
    priority: String(priority),
    active: true,
});

export const emptyRuleEngineFormValues = (): RuleEngineFormValues => ({
    scorecard: [],
    tiers: [{ name: 'Starter', minScore: '0', baseLimit: '' }],
    rules: [],
    guardrails: { minLimit: '', maxLimit: '', maxPctOfMonthlyVolume: '', volumeFieldKey: '' },
    inheritEligibleServices: true,
    eligibleServices: [],
});

const checkToForm = (check: LevelCheck) => ({
    op: check.op,
    value: check.op === 'equals' ? text(check.value) : '',
    min: check.op === 'between' ? text(check.min) : '',
    max: check.op === 'between' ? text(check.max) : '',
});

const levelToForm = (level: ScorecardLevel): LevelFormValues => ({
    label: level.label ?? '',
    ...checkToForm(level),
    points: text(level.points),
});

export const toRuleEngineFormValues = (config: RuleEngineConfig): RuleEngineFormValues => ({
    scorecard: config.scorecard.map(item => ({
        key: item.key,
        label: item.label,
        fieldKey: item.fieldKey,
        fieldLabel: item.fieldLabel,
        fieldType: item.fieldType,
        active: item.active,
        levels: item.levels.map(levelToForm),
    })),
    tiers: config.tiers.map(tier => ({
        name: tier.name,
        minScore: text(tier.minScore),
        baseLimit: text(tier.baseLimit),
    })),
    rules: [...(config.rules ?? [])]
        .sort((a, b) => a.priority - b.priority)
        .map(rule => ({
            key: rule.key,
            label: rule.label,
            fieldKey: rule.fieldKey,
            fieldLabel: rule.fieldLabel,
            fieldType: rule.fieldType,
            ...checkToForm(rule),
            effect: rule.effect,
            amount: text(rule.amount),
            priority: text(rule.priority),
            active: rule.active,
        })),
    guardrails: {
        minLimit: text(config.guardrails.minLimit),
        maxLimit: text(config.guardrails.maxLimit),
        maxPctOfMonthlyVolume: text(config.guardrails.maxPctOfMonthlyVolume),
        volumeFieldKey: config.guardrails.volumeFieldKey ?? '',
    },
    inheritEligibleServices: config.eligibleServices === undefined,
    eligibleServices: [...(config.eligibleServices ?? [])],
});

const formToCheck = (form: { op: LevelOp; value: string; min: string; max: string }): LevelCheck =>
    form.op === 'equals'
        ? { op: 'equals', value: form.value.trim() }
        : { op: 'between', min: number(form.min), max: number(form.max) };

const keyOf = (own: string, label: string, taken: string[]) =>
    own.trim() || keyFromLabel(label, taken);

export const toRuleEngineConfig = (values: RuleEngineFormValues): RuleEngineConfig => {
    const itemKeys: string[] = [];
    const scorecard: ScorecardItem[] = values.scorecard.map(item => {
        const key = keyOf(item.key, item.label, itemKeys);
        itemKeys.push(key);
        return {
            key,
            label: item.label.trim(),
            fieldKey: item.fieldKey,
            fieldLabel: item.fieldLabel,
            fieldType: item.fieldType as FormFieldType,
            active: item.active,
            levels: item.levels.map(level => ({
                ...(level.label.trim() ? { label: level.label.trim() } : {}),
                ...formToCheck(level),
                points: Number(level.points),
            })),
        };
    });
    const ruleKeys: string[] = [];
    const rules: EngineRule[] = values.rules.map(rule => {
        const key = keyOf(rule.key, rule.label, ruleKeys);
        ruleKeys.push(key);
        const needsAmount = EFFECT_META[rule.effect].amountLabel !== null;
        return {
            key,
            label: rule.label.trim(),
            fieldKey: rule.fieldKey,
            fieldLabel: rule.fieldLabel,
            fieldType: rule.fieldType as FormFieldType,
            ...formToCheck(rule),
            effect: rule.effect,
            amount: needsAmount ? Number(rule.amount) : null,
            priority: Number(rule.priority),
            active: rule.active,
        };
    });
    return {
        scorecard,
        tiers: values.tiers.map(tier => ({
            name: tier.name.trim(),
            minScore: Number(tier.minScore),
            baseLimit: Number(tier.baseLimit),
        })),
        rules,
        guardrails: {
            minLimit: Number(values.guardrails.minLimit),
            maxLimit: Number(values.guardrails.maxLimit),
            maxPctOfMonthlyVolume: Number(values.guardrails.maxPctOfMonthlyVolume),
            volumeFieldKey: values.guardrails.volumeFieldKey || null,
        },
        ...(values.inheritEligibleServices ? {} : { eligibleServices: values.eligibleServices }),
    };
};

export const renumberPriorities = (rules: RuleFormValues[]): RuleFormValues[] =>
    rules.map((rule, index) => ({ ...rule, priority: String((index + 1) * 10) }));

export const describeCheck = (check: {
    op: LevelOp;
    value?: string | number | boolean;
    min?: number | null;
    max?: number | null;
}) => {
    if (check.op === 'equals') return `equals ${text(check.value)}`;
    const hasMin = check.min !== null && check.min !== undefined;
    const hasMax = check.max !== null && check.max !== undefined;
    if (!hasMin) return `below ${check.max}`;
    if (!hasMax) return `${check.min} and above`;
    return `${check.min} to ${check.max}`;
};

export const linkedFieldsOf = (config: RuleEngineConfig, fields: LinkableField[]) => {
    const byKey = new Map(fields.map(field => [field.key, field]));
    const seen = new Set<string>();
    const linked: LinkableField[] = [];
    const add = (fieldKey: string, fallback: LinkableField) => {
        if (seen.has(fieldKey)) return;
        seen.add(fieldKey);
        linked.push(byKey.get(fieldKey) ?? fallback);
    };
    [...config.scorecard, ...(config.rules ?? [])].forEach(link =>
        add(link.fieldKey, {
            key: link.fieldKey,
            label: link.fieldLabel,
            type: link.fieldType,
            section: 'linked',
        })
    );
    const volumeKey = config.guardrails.volumeFieldKey;
    if (volumeKey) {
        add(volumeKey, { key: volumeKey, label: volumeKey, type: 'amount', section: 'linked' });
    }
    return linked;
};

export const emptyAnswersFor = (fields: LinkableField[]): FormValues =>
    Object.fromEntries(
        fields.map(field => {
            if (field.type === 'consent') return [field.key, false];
            if (field.type === 'checkboxGroup') return [field.key, [] as string[]];
            return [field.key, ''];
        })
    );

export const toAnswers = (values: FormValues): RuleEngineAnswers =>
    Object.fromEntries(
        Object.entries(values).filter(([, value]) => {
            if (Array.isArray(value)) return value.length > 0;
            return value !== '' && value !== undefined && value !== null;
        })
    );
