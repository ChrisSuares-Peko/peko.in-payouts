import { FormDocumentDefinition } from '@components/molecular/postpaidForm/types';

import { formatMoney } from './money';
import {
    AdminApplicationDocument,
    ApplicationAssessment,
    ApplicationDocumentsSummary,
    AuditUserType,
} from '../../types/postpaid/applications';
import { RuleEngineStep } from '../../types/postpaid/ruleEngines';

export type DocumentSlotState = 'toCheck' | 'verified' | 'rejected' | 'missing';

export interface DocumentSlot {
    definition: FormDocumentDefinition;
    files: AdminApplicationDocument[];
    state: DocumentSlotState;
}

export const slotStateOf = (files: AdminApplicationDocument[]): DocumentSlotState => {
    if (!files.length) return 'missing';
    if (files.some(file => file.status === 'uploaded')) return 'toCheck';
    if (files.some(file => file.status === 'rejected')) return 'rejected';
    return 'verified';
};

export const documentSlotsOf = (
    requiredDocuments: FormDocumentDefinition[],
    documents: AdminApplicationDocument[]
): DocumentSlot[] =>
    requiredDocuments.map(definition => {
        const files = documents.filter(file => file.documentType === definition.documentType);
        return { definition, files, state: slotStateOf(files) };
    });

export const documentSummaryOf = (slots: DocumentSlot[]): ApplicationDocumentsSummary =>
    slots.reduce(
        (summary, slot) => {
            const required = Boolean(slot.definition.required);
            if (required) summary.required += 1;
            if (slot.state === 'toCheck') summary.toCheck += 1;
            if (slot.state === 'rejected') summary.rejected += 1;
            if (slot.state === 'verified' && required) summary.verified += 1;
            return summary;
        },
        { required: 0, verified: 0, toCheck: 0, rejected: 0 }
    );

export const scoredFieldKeys = (assessment: ApplicationAssessment | null | undefined) =>
    new Set(
        (assessment?.breakdown ?? [])
            .filter(step => step.kind === 'score' && step.fieldKey)
            .map(step => step.fieldKey as string)
    );

export const reviewRuleOf = (assessment: ApplicationAssessment | null | undefined) =>
    assessment?.breakdown.find(step => step.kind === 'rule' && step.review) ?? null;

export const decliningRuleOf = (assessment: ApplicationAssessment | null | undefined) =>
    assessment?.breakdown.find(step => step.kind === 'rule' && step.effect === 'decline') ?? null;

export interface AssessmentLine {
    key: string;
    text: string;
    limit: number | null;
}

const GUARDRAIL_TEXT: Record<string, string> = {
    maxLimit: 'Guardrail: the maximum limit',
    maxPctOfMonthlyVolume: 'Guardrail: a share of the expected monthly spend',
    minLimit: 'Guardrail: the minimum limit',
};

const ruleEffectText = (step: RuleEngineStep) => {
    if (step.review) return 'needs a second approval';
    if (step.effect === 'decline') return 'declined';
    if (step.effect === 'cap') return `limit capped at ${formatMoney(step.limit)}`;
    if (step.effect === 'multiply') return `limit multiplied to ${formatMoney(step.limit)}`;
    return 'applied';
};

export const assessmentLinesOf = (assessment: ApplicationAssessment): AssessmentLine[] => {
    const lines: AssessmentLine[] = [];
    const rules = assessment.breakdown.filter(step => step.kind === 'rule');
    assessment.breakdown.forEach((step, index) => {
        if (step.kind === 'tier') {
            lines.push({
                key: `tier-${index}`,
                text: `Score ${assessment.score} reaches the ${step.tier} tier`,
                limit: step.limit ?? null,
            });
            if (!rules.length)
                lines.push({ key: 'rules', text: 'Rules: none applied', limit: null });
        }
        if (step.kind === 'rule') {
            lines.push({
                key: `rule-${index}`,
                text: `${step.label}: ${ruleEffectText(step)}`,
                limit: step.limit ?? null,
            });
        }
        if (step.kind === 'guardrail') {
            lines.push({
                key: `guardrail-${index}`,
                text: GUARDRAIL_TEXT[step.guardrail ?? ''] ?? `Guardrail: ${step.guardrail}`,
                limit: step.limit ?? null,
            });
        }
    });
    return lines;
};

export const answerText = (value: unknown) => {
    if (value === null || value === undefined || value === '') return 'No answer';
    if (Array.isArray(value)) return value.length ? value.join(', ') : 'None';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return String(value);
};

export interface PointsRow {
    key: string;
    label: string;
    answer: string;
    points: number;
}

export const pointsRowsOf = (assessment: ApplicationAssessment): PointsRow[] =>
    assessment.breakdown
        .filter(step => step.kind === 'score')
        .map((step, index) => ({
            key: step.key ?? `score-${index}`,
            label: step.label ?? step.fieldKey ?? '',
            answer: answerText(step.value),
            points: step.points ?? 0,
        }));

export const itemMaxOf = (assessment: ApplicationAssessment) =>
    assessment.breakdown.find(step => step.kind === 'score')?.itemMax ?? null;

export const actorLabel = (userType?: AuditUserType | null) => {
    if (userType === 'corporate') return 'Corporate';
    if (userType === 'system' || userType === 'service') return 'Automatic';
    return null;
};

export const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
    `${count} ${count === 1 ? singular : pluralForm}`;
