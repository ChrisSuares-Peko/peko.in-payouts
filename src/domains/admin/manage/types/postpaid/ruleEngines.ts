import { FormFieldOption, FormFieldType } from '@components/molecular/postpaidForm/types';

export type RuleEngineStatus = 'draft' | 'active' | 'archived';

export type LevelOp = 'equals' | 'between';

export type RuleEffect = 'decline' | 'cap' | 'multiply' | 'review';

export type TestSource = 'draft' | 'published';

export type AssessmentDecision = 'autoApproved' | 'needsApproval' | 'declined';

export type AnswerValue = string | number | boolean | string[];

export type RuleEngineAnswers = Record<string, AnswerValue>;

export interface FieldLink {
    fieldKey: string;
    fieldLabel: string;
    fieldType: FormFieldType;
}

export interface LevelCheck {
    op: LevelOp;
    value?: string | number | boolean;
    min?: number | null;
    max?: number | null;
}

export interface ScorecardLevel extends LevelCheck {
    label?: string;
    points: number;
}

export interface ScorecardItem extends FieldLink {
    key: string;
    label: string;
    active: boolean;
    levels: ScorecardLevel[];
}

export interface Tier {
    name: string;
    minScore: number;
    baseLimit: number;
}

export interface EngineRule extends FieldLink, LevelCheck {
    key: string;
    label: string;
    effect: RuleEffect;
    amount: number | null;
    priority: number;
    active: boolean;
}

export interface Guardrails {
    minLimit: number;
    maxLimit: number;
    maxPctOfMonthlyVolume: number;
    volumeFieldKey: string | null;
}

export interface RuleEngineConfig {
    scorecard: ScorecardItem[];
    tiers: Tier[];
    rules: EngineRule[];
    guardrails: Guardrails;
    eligibleServices?: string[];
}

export interface RuleEngineRow {
    id: string;
    tenantId: string;
    name: string;
    category: string | null;
    isDefault: boolean;
    status: RuleEngineStatus;
    version: number;
    publishedBy: string | null;
    publishedByName?: string | null;
    publishedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface RuleEngineDetail extends RuleEngineRow {
    config: RuleEngineConfig | null;
    draftConfig: RuleEngineConfig | null;
}

export interface RuleEngineDetailResponse {
    ruleEngine: RuleEngineDetail;
    pendingApprovalId: string | null;
}

export interface RuleEnginesListPayload {
    status?: RuleEngineStatus | '';
    page: number;
    itemsPerPage: number;
}

export interface RuleEnginesListResponse {
    count: number;
    rows: RuleEngineRow[];
}

export interface CreateRuleEnginePayload {
    name: string;
    category?: string | null;
    draftConfig?: RuleEngineConfig;
}

export interface LinkableField {
    key: string;
    label: string;
    type: FormFieldType;
    section: string;
    options?: FormFieldOption[];
}

export interface LinkableFieldsResponse {
    form: { id: string; name: string; version: number; status: string } | null;
    fields: LinkableField[];
}

export interface RuleEngineStep {
    kind: 'score' | 'tier' | 'rule' | 'guardrail';
    key?: string;
    label?: string;
    fieldKey?: string;
    value?: unknown;
    level?: string | null;
    levelPoints?: number;
    maxPoints?: number;
    itemMax?: number;
    points?: number;
    tier?: string;
    effect?: RuleEffect;
    guardrail?: string;
    limit?: number;
    review?: boolean;
}

export interface RuleEngineTestResult {
    score: number;
    tier: string;
    limit: number;
    decision: AssessmentDecision;
    steps: RuleEngineStep[];
}

export interface RuleEngineTestResponse {
    source: TestSource;
    result: RuleEngineTestResult;
}

export interface PublishRuleEngineResponse {
    approvalId: string;
    status: 'pending';
}

export type RuleEngineSection =
    | 'scorecard'
    | 'tiers'
    | 'rules'
    | 'guardrails'
    | 'services'
    | 'test'
    | 'publish';

export interface LevelFormValues {
    label: string;
    op: LevelOp;
    value: string;
    min: string;
    max: string;
    points: string;
}

export interface ScorecardItemFormValues {
    key: string;
    label: string;
    fieldKey: string;
    fieldLabel: string;
    fieldType: FormFieldType | '';
    active: boolean;
    levels: LevelFormValues[];
}

export interface TierFormValues {
    name: string;
    minScore: string;
    baseLimit: string;
}

export interface RuleFormValues {
    key: string;
    label: string;
    fieldKey: string;
    fieldLabel: string;
    fieldType: FormFieldType | '';
    op: LevelOp;
    value: string;
    min: string;
    max: string;
    effect: RuleEffect;
    amount: string;
    priority: string;
    active: boolean;
}

export interface RuleEngineFormValues {
    scorecard: ScorecardItemFormValues[];
    tiers: TierFormValues[];
    rules: RuleFormValues[];
    guardrails: {
        minLimit: string;
        maxLimit: string;
        maxPctOfMonthlyVolume: string;
        volumeFieldKey: string;
    };
    inheritEligibleServices: boolean;
    eligibleServices: string[];
}
