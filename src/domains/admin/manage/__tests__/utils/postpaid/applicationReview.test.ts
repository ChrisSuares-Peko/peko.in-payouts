import { describe, expect, it } from 'vitest';

import {
    AdminApplicationDocument,
    ApplicationAssessment,
} from '../../../types/postpaid/applications';
import {
    actorLabel,
    assessmentLinesOf,
    decliningRuleOf,
    documentSlotsOf,
    documentSummaryOf,
    itemMaxOf,
    plural,
    pointsRowsOf,
    reviewRuleOf,
    scoredFieldKeys,
    slotStateOf,
} from '../../../utils/postpaid/applicationReview';

const file = (over: Partial<AdminApplicationDocument> = {}): AdminApplicationDocument => ({
    id: '9',
    documentType: 'pan',
    originalName: 'pan.pdf',
    status: 'uploaded',
    remarks: null,
    reviewedBy: null,
    uploadedAt: '2026-11-24T05:40:00.000Z',
    updatedAt: '2026-11-24T05:40:00.000Z',
    ...over,
});

const requiredDocuments = [
    { documentType: 'pan', step: 'documents' as const, label: 'Company PAN', required: true },
    {
        documentType: 'statements',
        step: 'documents' as const,
        label: 'Bank statements',
        required: true,
        multiple: true,
    },
    { documentType: 'other', step: 'documents' as const, label: 'Other', required: false },
];

const assessment = (over: Partial<ApplicationAssessment> = {}): ApplicationAssessment => ({
    id: '21',
    assessmentType: 'onboarding',
    ruleEngineId: '7',
    ruleEngineVersion: 3,
    inputs: {},
    score: 78,
    tier: 'Growth',
    suggestedLimit: '90000.00',
    decision: 'autoApproved',
    breakdown: [
        {
            kind: 'score',
            key: 'entity',
            label: 'Legal entity type',
            fieldKey: 'legalEntityType',
            value: 'Private Limited Company',
            level: 'Private limited',
            levelPoints: 10,
            maxPoints: 15,
            itemMax: 16.67,
            points: 11.11,
        },
        {
            kind: 'score',
            key: 'years',
            label: 'Years in business',
            fieldKey: 'incorporationDate',
            value: '7.5 years',
            level: '5 and above',
            levelPoints: 15,
            maxPoints: 15,
            itemMax: 16.67,
            points: 16.67,
        },
        { kind: 'tier', tier: 'Growth', limit: 100000 },
        { kind: 'guardrail', guardrail: 'maxPctOfMonthlyVolume', limit: 90000 },
    ],
    createdBy: null,
    createdAt: '2026-11-28T04:42:00.000Z',
    ...over,
});

describe('document slots', () => {
    it('derives one state per slot from its files', () => {
        expect(slotStateOf([])).toBe('missing');
        expect(
            slotStateOf([file({ status: 'verified' }), file({ id: '10', status: 'uploaded' })])
        ).toBe('toCheck');
        expect(
            slotStateOf([file({ status: 'verified' }), file({ id: '10', status: 'rejected' })])
        ).toBe('rejected');
        expect(slotStateOf([file({ status: 'verified' })])).toBe('verified');
    });

    it('groups the files by slot and counts the required ones like the server', () => {
        const slots = documentSlotsOf(requiredDocuments, [
            file({ status: 'verified' }),
            file({ id: '10', documentType: 'statements', status: 'verified' }),
            file({ id: '11', documentType: 'statements', status: 'uploaded' }),
            file({ id: '12', documentType: 'other', status: 'rejected' }),
        ]);

        expect(
            slots.map(slot => [slot.definition.documentType, slot.state, slot.files.length])
        ).toEqual([
            ['pan', 'verified', 1],
            ['statements', 'toCheck', 2],
            ['other', 'rejected', 1],
        ]);
        expect(documentSummaryOf(slots)).toEqual({
            required: 2,
            verified: 1,
            toCheck: 1,
            rejected: 1,
        });
    });

    it('does not count an optional verified slot as a required one', () => {
        const slots = documentSlotsOf(requiredDocuments, [
            file({ id: '12', documentType: 'other', status: 'verified' }),
        ]);

        expect(documentSummaryOf(slots)).toEqual({
            required: 2,
            verified: 0,
            toCheck: 0,
            rejected: 0,
        });
    });
});

describe('scored keys and rules', () => {
    it('collects the field keys the scorecard used', () => {
        expect([...scoredFieldKeys(assessment())]).toEqual([
            'legalEntityType',
            'incorporationDate',
        ]);
        expect(scoredFieldKeys(null).size).toBe(0);
    });

    it('finds the rule that asks for a second approval or declines', () => {
        const withRules = assessment({
            breakdown: [
                { kind: 'tier', tier: 'Growth', limit: 100000 },
                {
                    kind: 'rule',
                    key: 'r1',
                    label: 'Young company',
                    effect: 'review',
                    review: true,
                    limit: 100000,
                },
                { kind: 'rule', key: 'r2', label: 'Blocked sector', effect: 'decline', limit: 0 },
            ],
        });

        expect(reviewRuleOf(withRules)?.label).toBe('Young company');
        expect(decliningRuleOf(withRules)?.label).toBe('Blocked sector');
        expect(reviewRuleOf(assessment())).toBeNull();
    });
});

describe('assessment lines', () => {
    it('explains the tier, the rules and the guardrail in plain words', () => {
        expect(assessmentLinesOf(assessment())).toEqual([
            { key: 'tier-2', text: 'Score 78 reaches the Growth tier', limit: 100000 },
            { key: 'rules', text: 'Rules: none applied', limit: null },
            {
                key: 'guardrail-3',
                text: 'Guardrail: a share of the expected monthly spend',
                limit: 90000,
            },
        ]);
    });

    it('lists every applied rule with its effect', () => {
        const lines = assessmentLinesOf(
            assessment({
                breakdown: [
                    { kind: 'tier', tier: 'Growth', limit: 100000 },
                    {
                        kind: 'rule',
                        key: 'r1',
                        label: 'Young company',
                        effect: 'cap',
                        limit: 50000,
                    },
                    {
                        kind: 'rule',
                        key: 'r2',
                        label: 'High spend',
                        effect: 'review',
                        review: true,
                        limit: 50000,
                    },
                    { kind: 'guardrail', guardrail: 'minLimit', limit: 50000 },
                ],
            })
        );

        expect(lines.map(line => line.text)).toEqual([
            'Score 78 reaches the Growth tier',
            'Young company: limit capped at ₹ 50,000.00',
            'High spend: needs a second approval',
            'Guardrail: the minimum limit',
        ]);
    });

    it('lists the points by answer with the item maximum', () => {
        expect(pointsRowsOf(assessment())).toEqual([
            {
                key: 'entity',
                label: 'Legal entity type',
                answer: 'Private Limited Company',
                points: 11.11,
            },
            { key: 'years', label: 'Years in business', answer: '7.5 years', points: 16.67 },
        ]);
        expect(itemMaxOf(assessment())).toBe(16.67);
        expect(itemMaxOf(assessment({ breakdown: [] }))).toBeNull();
    });
});

describe('labels', () => {
    it('names the actor of a timeline entry', () => {
        expect(actorLabel('corporate')).toBe('Corporate');
        expect(actorLabel('system')).toBe('Automatic');
        expect(actorLabel('admin')).toBeNull();
        expect(actorLabel(null)).toBeNull();
    });

    it('pluralises counts', () => {
        expect(plural(1, 'document')).toBe('1 document');
        expect(plural(2, 'document')).toBe('2 documents');
        expect(plural(0, 'slot')).toBe('0 slots');
    });
});
