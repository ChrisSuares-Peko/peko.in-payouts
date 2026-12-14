import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';
import { useFormikContext } from 'formik';

import { displayValueFor, isFieldVisible, renderGroupTemplate } from './formHelpers';
import { FormDefinition, FormFieldDefinition, FormValues, UploadedByType } from './types';
import KeyValueTable from '../postpaidUi/KeyValueTable';
import SectionCard from '../postpaidUi/SectionCard';

type ReviewRow = { key: string; label: ReactNode; value: string };

type LabelExtra = (fieldKey: string) => ReactNode;

const labelWith = (label: string, fieldKey: string, labelExtra?: LabelExtra): ReactNode => {
    const extra = labelExtra?.(fieldKey);
    if (!extra) return label;
    return (
        <Flex align="center" gap={8} wrap>
            {label}
            {extra}
        </Flex>
    );
};

const rowsForSection = (
    definition: FormDefinition,
    sectionKey: string,
    values: FormValues,
    labelExtra?: LabelExtra
): ReviewRow[] => {
    const rows: ReviewRow[] = [];
    const seenGroups = new Set<string>();
    definition.fields
        .filter(field => field.section === sectionKey && isFieldVisible(field, values))
        .forEach((field: FormFieldDefinition) => {
            if (field.reviewGroup) {
                if (seenGroups.has(field.reviewGroup)) return;
                seenGroups.add(field.reviewGroup);
                const group = definition.layout.reviewGroups.find(
                    item => item.key === field.reviewGroup
                );
                if (group)
                    rows.push({
                        key: group.key,
                        label: group.label,
                        value: renderGroupTemplate(group.template, values) || '-',
                    });
                return;
            }
            rows.push({
                key: field.key,
                label: labelWith(field.reviewLabel ?? field.label, field.key, labelExtra),
                value: displayValueFor(field, values[field.key]),
            });
        });
    return rows;
};

type ReviewSummaryBodyProps = {
    definition: FormDefinition;
    values: FormValues;
    documents?: UploadedByType;
    sectionExtra?: (sectionKey: string) => ReactNode;
    labelExtra?: LabelExtra;
    showDocuments?: boolean;
};

export const ReviewSummaryBody = ({
    definition,
    values,
    documents,
    sectionExtra,
    labelExtra,
    showDocuments = true,
}: ReviewSummaryBodyProps) => (
    <>
        {definition.layout.sections.map(section => (
            <SectionCard
                key={section.key}
                title={section.title}
                extra={sectionExtra?.(section.key)}
            >
                <KeyValueTable rows={rowsForSection(definition, section.key, values, labelExtra)} />
            </SectionCard>
        ))}
        {showDocuments && (
            <SectionCard title="Documents" extra={sectionExtra?.('documents')}>
                <KeyValueTable
                    rows={definition.requiredDocuments.map(document => {
                        const files = documents?.[document.documentType] ?? [];
                        return {
                            key: document.documentType,
                            label: document.reviewLabel ?? document.label,
                            value: files.length ? (
                                files.map(file => file.originalName).join(', ')
                            ) : (
                                <Typography.Text className="text-sm text-inkMuted">
                                    Not uploaded
                                </Typography.Text>
                            ),
                        };
                    })}
                />
            </SectionCard>
        )}
    </>
);

type ReviewSummaryProps = {
    definition: FormDefinition;
    documents?: UploadedByType;
    sectionExtra?: (sectionKey: string) => ReactNode;
};

const ReviewSummary = ({ definition, documents, sectionExtra }: ReviewSummaryProps) => {
    const { values } = useFormikContext<FormValues>();
    return (
        <ReviewSummaryBody
            definition={definition}
            values={values}
            documents={documents}
            sectionExtra={sectionExtra}
        />
    );
};

export default ReviewSummary;
