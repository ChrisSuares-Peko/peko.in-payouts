import { Button, Flex, Typography } from 'antd';

import { ReviewSummaryBody } from '@components/molecular/postpaidForm/ReviewSummary';
import {
    FormDefinition,
    FormStep,
    FormValues,
    UploadedByType,
} from '@components/molecular/postpaidForm/types';

import ApplyFooter from './ApplyFooter';
import Note from '../common/Note';

export const SUBMIT_NOTE =
    'After you submit, our team reviews your application. You can’t make changes while it’s in review, and we’ll email you at every update.';

export const FIX_BEFORE_SUBMIT = 'Please fix the following before you submit';

type ErrorLine = { key: string; message: string; step: FormStep };

const stepOfSection = (definition: FormDefinition, sectionKey?: string): FormStep =>
    sectionKey === 'documents'
        ? 'documents'
        : (definition.layout.sections.find(section => section.key === sectionKey)?.step ??
          'business');

export const errorLines = (
    definition: FormDefinition,
    fieldErrors: Record<string, string>,
    documentErrors: Record<string, string>
): ErrorLine[] => [
    ...Object.entries(fieldErrors).map(([key, message]) => ({
        key,
        message,
        step: stepOfSection(
            definition,
            definition.fields.find(field => field.key === key)?.section
        ),
    })),
    ...Object.entries(documentErrors).map(([key, message]) => ({
        key: `document-${key}`,
        message,
        step:
            definition.requiredDocuments.find(document => document.documentType === key)?.step ??
            'documents',
    })),
];

type StepReviewProps = {
    definition: FormDefinition;
    answers: FormValues;
    uploaded: UploadedByType;
    fieldErrors: Record<string, string>;
    documentErrors: Record<string, string>;
    isSaving: boolean;
    onBack: () => void;
    onEdit: (step: FormStep) => void;
    onSaveDraft: () => void;
    onSubmit: () => void;
};

const StepReview = ({
    definition,
    answers,
    uploaded,
    fieldErrors,
    documentErrors,
    isSaving,
    onBack,
    onEdit,
    onSaveDraft,
    onSubmit,
}: StepReviewProps) => {
    const lines = errorLines(definition, fieldErrors, documentErrors);
    return (
        <Flex vertical gap={16}>
            {lines.length > 0 && (
                <Note tone="danger" message={FIX_BEFORE_SUBMIT}>
                    <Flex vertical gap={4}>
                        {lines.map(line => (
                            <Typography.Link key={line.key} onClick={() => onEdit(line.step)}>
                                {line.message}
                            </Typography.Link>
                        ))}
                    </Flex>
                </Note>
            )}
            <ReviewSummaryBody
                definition={definition}
                values={answers}
                documents={uploaded}
                sectionExtra={sectionKey => (
                    <Button
                        type="link"
                        className="px-0"
                        onClick={() => onEdit(stepOfSection(definition, sectionKey))}
                    >
                        Edit
                    </Button>
                )}
            />
            <Typography.Text className="text-sm text-textBody">{SUBMIT_NOTE}</Typography.Text>
            <ApplyFooter
                backLabel="Back"
                onBack={onBack}
                onSaveDraft={onSaveDraft}
                primaryLabel="Submit application"
                onPrimary={onSubmit}
                isSaving={isSaving}
            />
        </Flex>
    );
};

export default StepReview;
