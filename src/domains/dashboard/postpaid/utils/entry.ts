import {
    documentsForStep,
    fieldsForStep,
    isFieldVisible,
} from '@components/molecular/postpaidForm/formHelpers';
import { FormValues } from '@components/molecular/postpaidForm/types';

import {
    applicationPath,
    applyLandingPath,
    applyStepPath,
    uploadedByType,
} from './applicationMeta';
import { dashboardPath } from './walletMeta';
import { ApplyStep, PostpaidApplication, PostpaidWallet } from '../types';

const hasValue = (value: unknown) =>
    Array.isArray(value)
        ? value.length > 0
        : value !== '' && value !== undefined && value !== null && value !== false;

export const firstIncompleteStep = (application: PostpaidApplication): ApplyStep => {
    const { form } = application;
    const answers = application.answers as FormValues;
    const missingField = (step: ApplyStep) =>
        fieldsForStep(form, step).some(
            field =>
                field.required && isFieldVisible(field, answers) && !hasValue(answers[field.key])
        );
    if (missingField('business')) return 'business';
    const uploaded = uploadedByType(application);
    const missingDocument = documentsForStep(form, 'documents').some(
        slot =>
            slot.required &&
            !(uploaded[slot.documentType] ?? []).some(file => file.status !== 'rejected')
    );
    if (missingDocument) return 'documents';
    if (missingField('signatory')) return 'signatory';
    return 'review';
};

export const resolveEntryRoute = (
    application: PostpaidApplication | null,
    wallet: PostpaidWallet | null = null
): string => {
    if (wallet) return dashboardPath();
    if (!application) return applyLandingPath();
    if (application.status === 'draft') return applyStepPath(firstIncompleteStep(application));
    return applicationPath();
};
