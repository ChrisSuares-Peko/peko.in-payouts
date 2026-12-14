import dayjs from 'dayjs';

import { sectionsForStep } from '@components/molecular/postpaidForm/formHelpers';
import { FormFieldDefinition } from '@components/molecular/postpaidForm/types';
import type { StatusTone } from '@components/molecular/postpaidUi/statusTone';
import { paths } from '@routes/paths';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import {
    ApplicationStage,
    ApplicationStatus,
    ApplyStep,
    BillPaymentMethod,
    PostpaidApplication,
} from '../types';

export type { StatusTone } from '@components/molecular/postpaidUi/statusTone';
export { TAG_CLASS, TONE_CLASSES } from '@components/molecular/postpaidUi/statusTone';

export const APPLICATION_STATUS_META: Record<
    ApplicationStatus,
    { tone: StatusTone; label: string }
> = {
    draft: { tone: 'neutral', label: 'Draft' },
    submitted: { tone: 'info', label: 'In review' },
    inReview: { tone: 'info', label: 'In review' },
    infoRequested: { tone: 'warning', label: 'Action needed' },
    approved: { tone: 'success', label: 'Approved' },
    rejected: { tone: 'neutral', label: 'Not approved' },
};

export const STAGE_STEPS: { key: Exclude<ApplicationStage, null>; title: string }[] = [
    { key: 'submitted', title: 'Submitted' },
    { key: 'review', title: 'In review' },
    { key: 'approval', title: 'Approval' },
    { key: 'agreement', title: 'Agreement' },
    { key: 'active', title: 'Active' },
];

export const stageIndexOf = (stage: ApplicationStage) =>
    stage ? STAGE_STEPS.findIndex(step => step.key === stage) : -1;

export const APPLY_STEPS: { key: ApplyStep; title: string; description: string; path: string }[] = [
    {
        key: 'business',
        title: 'Business details',
        description: 'Company information',
        path: paths.postpaid.applyBusiness,
    },
    {
        key: 'documents',
        title: 'Documents',
        description: 'KYB documents',
        path: paths.postpaid.applyDocuments,
    },
    {
        key: 'signatory',
        title: 'Authorised signatory',
        description: 'Signatory and consents',
        path: paths.postpaid.applySignatory,
    },
    {
        key: 'review',
        title: 'Review and submit',
        description: 'Check everything',
        path: paths.postpaid.applyReview,
    },
];

export const adjacentStep = (step: ApplyStep, offset: 1 | -1): ApplyStep | null => {
    const index = APPLY_STEPS.findIndex(item => item.key === step);
    return APPLY_STEPS[index + offset]?.key ?? null;
};

export const applyStepPath = (step: ApplyStep) =>
    `${paths.dashboard.postpaid}/${APPLY_STEPS.find(item => item.key === step)?.path ?? paths.postpaid.applyBusiness}`;

export const applicationPath = () => `${paths.dashboard.postpaid}/${paths.postpaid.application}`;

export const applyLandingPath = () => `${paths.dashboard.postpaid}/${paths.postpaid.apply}`;

export const activatePath = () => `${paths.dashboard.postpaid}/${paths.postpaid.activate}`;

export const PAYMENT_METHOD_LABELS: Record<BillPaymentMethod, string> = {
    autopay: 'Autopay from a card mandate',
    bankTransfer: 'Bank transfer with a payment reference',
};

export const formatMoney = (value: string | number | null | undefined) =>
    value === null || value === undefined || value === ''
        ? '-'
        : `₹ ${formatNumberWithLocalString(value)}`;

export const formatDateTime = (iso?: string | null) =>
    iso ? dayjs(iso).format('DD MMM YYYY, hh:mm A') : '-';

export const formatDate = (iso?: string | null) => (iso ? dayjs(iso).format('DD MMM YYYY') : '-');

export const uploadedByType = (application: PostpaidApplication | null) =>
    (application?.documents ?? []).reduce<Record<string, PostpaidApplication['documents']>>(
        (acc, document) => {
            (acc[document.documentType] = acc[document.documentType] ?? []).push(document);
            return acc;
        },
        {}
    );

const answerFor = (
    application: PostpaidApplication,
    pick: (field: FormFieldDefinition) => boolean
) => {
    const field = application.form.fields.find(pick);
    const value = field ? application.answers[field.key] : undefined;
    return typeof value === 'string' ? value : '';
};

export const summaryOf = (application: PostpaidApplication) => {
    const signatorySections = new Set(
        sectionsForStep(application.form, 'signatory').map(section => section.key)
    );
    return {
        company:
            answerFor(application, field => field.prefillFrom === 'corporate.name') ||
            answerFor(application, field => field.key === 'companyName'),
        signatory:
            answerFor(application, field => field.key === 'signatoryName') ||
            answerFor(
                application,
                field => field.type === 'text' && signatorySections.has(field.section)
            ),
        documents: application.documents.filter(document => document.status !== 'rejected').length,
    };
};
