import type { StatusTone } from '@components/molecular/statusTag';
import { paths } from '@routes/paths';

import { OnboardingFormStatus } from '../../../types/postpaid/forms';

export const FORM_STATUS_META: Record<OnboardingFormStatus, { tone: StatusTone; label: string }> = {
    draft: { tone: 'neutral', label: 'Draft' },
    active: { tone: 'success', label: 'Active' },
    retired: { tone: 'neutral', label: 'Retired' },
};

export const FORM_STATUS_OPTIONS: { label: string; value: OnboardingFormStatus | '' }[] = [
    { value: '', label: 'All statuses' },
    ...(Object.keys(FORM_STATUS_META) as OnboardingFormStatus[]).map(value => ({
        value,
        label: FORM_STATUS_META[value].label,
    })),
];

export type FormSection = 'questions' | 'documents' | 'review' | 'publish';

export const FORM_SECTIONS: { key: FormSection; label: string; hint: string }[] = [
    { key: 'questions', label: 'Questions', hint: 'Grouped by section' },
    { key: 'documents', label: 'Documents', hint: 'Required uploads' },
    { key: 'review', label: 'Review and uploads', hint: 'Summary groups and file rules' },
    { key: 'publish', label: 'Publish', hint: 'Make this version active' },
];

export const FORM_EDITOR_SECTIONS: FormSection[] = ['questions', 'documents', 'review'];

export const formsListPath = () => `${paths.systemUser.postpaid}/${paths.postpaidAdmin.forms}`;

export const formDetailPath = (id: string) => `${formsListPath()}/${id}`;

export const ruleEngineDetailPath = (id: string) =>
    `${paths.systemUser.postpaid}/${paths.postpaidAdmin.ruleEngines}/${id}`;
