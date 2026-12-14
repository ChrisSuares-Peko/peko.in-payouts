import {
    LinkableField,
    RuleEngineConfig,
    RuleEngineDetail,
} from '../../../../types/postpaid/ruleEngines';

export const fields: LinkableField[] = [
    {
        key: 'legalEntityType',
        label: 'Legal entity type',
        type: 'select',
        section: 'company',
        options: [
            { value: 'privateLimited', label: 'Private Limited Company' },
            { value: 'llp', label: 'Limited Liability Partnership' },
        ],
    },
    { key: 'incorporationDate', label: 'Date of incorporation', type: 'date', section: 'company' },
    { key: 'annualNetProfit', label: 'Annual net profit', type: 'number', section: 'about' },
    {
        key: 'expectedMonthlySpend',
        label: 'Expected monthly spend',
        type: 'amount',
        section: 'about',
    },
];

export const config: RuleEngineConfig = {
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
                { op: 'equals', value: 'llp', points: 8 },
            ],
        },
    ],
    tiers: [{ name: 'Starter', minScore: 0, baseLimit: 5000 }],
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
    ],
    guardrails: {
        minLimit: 5000,
        maxLimit: 500000,
        maxPctOfMonthlyVolume: 150,
        volumeFieldKey: 'expectedMonthlySpend',
    },
    eligibleServices: ['tbo_airline'],
};

export const detail: RuleEngineDetail = {
    id: '7',
    tenantId: 'peko',
    name: 'Default',
    category: null,
    isDefault: false,
    status: 'draft',
    version: 0,
    publishedBy: null,
    publishedAt: null,
    createdAt: '2026-11-24T00:00:00.000Z',
    updatedAt: '2026-11-24T00:00:00.000Z',
    config: null,
    draftConfig: config,
};
