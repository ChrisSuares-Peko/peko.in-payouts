import { FormDefinition } from '@components/molecular/postpaidForm/types';

import { AssessmentDecision, RuleEffect, RuleEngineAnswers, RuleEngineStep } from './ruleEngines';
import { BillPaymentMethod } from './settings';

export type PostpaidApplicationStatus =
    | 'draft'
    | 'submitted'
    | 'inReview'
    | 'infoRequested'
    | 'approved'
    | 'rejected';

export type ApplicationsListFilter =
    | PostpaidApplicationStatus
    | 'open'
    | 'all'
    | 'waitingForApproval';

export type ApplicationsSort = 'oldest' | 'newest';

export type PostpaidApplicationStage = 'submitted' | 'review' | 'approval' | 'agreement' | 'active';

export type ApplicationDocumentStatus = 'uploaded' | 'verified' | 'rejected';

export type ReviewAction = 'startReview' | 'reject';

export type AuditUserType = 'admin' | 'corporate' | 'service' | 'system';

export interface ApplicationCorporate {
    id: string;
    name: string | null;
    contactPersonName: string | null;
    email: string | null;
    mobileNo: string | null;
    username?: string | null;
}

export interface ApplicationAppliedRule {
    key: string;
    label: string;
    effect: RuleEffect;
    review: boolean;
}

export interface ApplicationAssessmentSummary {
    id: string;
    score: number;
    tier: string;
    suggestedLimit: string | number;
    decision: AssessmentDecision;
    appliedRules: ApplicationAppliedRule[];
    ruleEngineId: string;
    ruleEngineVersion: number;
    createdBy: string | null;
    createdByName?: string | null;
    createdAt: string;
}

export interface ApplicationDocumentsSummary {
    required: number;
    verified: number;
    toCheck: number;
    rejected: number;
}

export interface ApplicationsCounts {
    open: number;
    approved: number;
    rejected: number;
    draft: number;
    all: number;
}

export interface PostpaidApplicationRow {
    id: string;
    reference: string;
    corporateId: string;
    corporate: ApplicationCorporate | null;
    status: PostpaidApplicationStatus;
    stage: PostpaidApplicationStage | null;
    formVersion: number;
    openRequests: number;
    submittedAt: string | null;
    reviewedBy: string | null;
    reviewerName?: string | null;
    decidedAt: string | null;
    updatedAt: string;
    latestAssessment: ApplicationAssessmentSummary | null;
    documents: ApplicationDocumentsSummary;
    pendingApprovalId: string | null;
    waitingSince: string | null;
}

export interface AdminApplicationDocument {
    id: string;
    documentType: string;
    originalName: string | null;
    status: ApplicationDocumentStatus;
    remarks: string | null;
    reviewedBy: string | null;
    reviewedByName?: string | null;
    uploadedAt: string;
    updatedAt: string;
}

export interface AdminInfoRequest {
    id: string;
    documentType: string;
    title: string;
    description: string;
    status: 'requested' | 'received';
    requestedAt: string;
    receivedAt: string | null;
}

export interface ApplicationTimelineEntry {
    label: string;
    at: string;
    username?: string | null;
    userType?: AuditUserType | null;
    userName?: string | null;
}

export interface ApplicationFormSnapshot extends FormDefinition {
    id: string;
    name: string;
    version: number;
}

export interface ApplicationAssessment {
    id: string;
    assessmentType: 'onboarding' | 'monthlyReview' | 'manual';
    ruleEngineId: string;
    ruleEngineVersion: number;
    inputs: RuleEngineAnswers;
    score: number;
    tier: string;
    suggestedLimit: string | number;
    decision: AssessmentDecision;
    breakdown: RuleEngineStep[];
    createdBy: string | null;
    createdByName?: string | null;
    createdAt: string;
}

export interface ApplicationOffer {
    creditLimit: string | number;
    assessmentId: string;
    ruleEngineId: string;
    ruleEngineVersion: number;
    score: number;
    tier: string;
    decidedBy: string;
    paymentMethod?: BillPaymentMethod | null;
    acceptedAt?: string | null;
    creditAccountId?: string | null;
}

export interface ApplicationAccount {
    id: string;
    status: 'active' | 'frozen' | 'suspended' | 'closed';
    creditLimit: string | number;
    autopayEnabled: boolean;
}

export interface PendingApprovalSummary {
    id: string;
    type: string;
    payload: Record<string, unknown>;
    requestedBy: string;
    requestedByName: string | null;
    createdAt: string;
}

export interface AssessmentOutcome {
    assessment: ApplicationAssessment;
}

export interface ApproveOutcome {
    applicationStatus: PostpaidApplicationStatus;
    approvalId: string | null;
    creditLimit: number;
}

export interface PostpaidApplicationDetail extends Omit<PostpaidApplicationRow, 'documents'> {
    formId: string;
    answers: Record<string, unknown>;
    documents: AdminApplicationDocument[];
    documentSummary: ApplicationDocumentsSummary;
    remarks: string | null;
    requests: AdminInfoRequest[];
    submittedBy: string | null;
    timeline: ApplicationTimelineEntry[];
    form: ApplicationFormSnapshot;
    assessments: ApplicationAssessment[];
    pendingApproval: PendingApprovalSummary | null;
    offer: ApplicationOffer | null;
    account: ApplicationAccount | null;
}

export interface ApplicationsListPayload {
    status?: ApplicationsListFilter | '';
    searchText?: string;
    sort?: ApplicationsSort;
    page: number;
    itemsPerPage: number;
}

export interface ApplicationsListResponse {
    count: number;
    rows: PostpaidApplicationRow[];
    counts: ApplicationsCounts;
}

export interface ReviewApplicationResponse {
    applicationId: string;
    status: PostpaidApplicationStatus;
}

export interface InfoRequestInput {
    documentType: string;
    title: string;
    description: string;
}

export interface RequestInfoValues {
    remarks: string;
    requests: InfoRequestInput[];
}

export interface DocumentFile {
    buffer: { data: number[] };
    type: string;
}
