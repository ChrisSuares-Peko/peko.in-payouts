import {
    FormDefinition,
    FormDocumentDefinition,
    FormFieldDefinition,
    FormFieldType,
    FormSection,
    ReviewGroup,
} from '@components/molecular/postpaidForm/types';

import { FieldEditorValues, OnboardingFormDetail } from '../../types/postpaid/forms';

export const FIELD_TYPE_OPTIONS: { value: FormFieldType; label: string }[] = [
    { value: 'text', label: 'Text' },
    { value: 'textarea', label: 'Long text' },
    { value: 'select', label: 'Dropdown' },
    { value: 'date', label: 'Date' },
    { value: 'amount', label: 'Amount (₹)' },
    { value: 'number', label: 'Number (count)' },
    { value: 'radio', label: 'Single choice' },
    { value: 'checkboxGroup', label: 'Multiple choice' },
    { value: 'email', label: 'Email' },
    { value: 'phone', label: 'Mobile number' },
    { value: 'consent', label: 'Consent checkbox' },
];

export const OPTION_FIELD_TYPES: FormFieldType[] = ['select', 'radio', 'checkboxGroup'];

export const SECTION_STEP_OPTIONS = [
    { value: 'business', label: 'Business details' },
    { value: 'signatory', label: 'Authorised signatory' },
];

export const DOCUMENT_STEP_OPTIONS = [
    { value: 'documents', label: 'Documents' },
    { value: 'signatory', label: 'Authorised signatory' },
];

export const PERIOD_OPTIONS = [
    { value: '', label: 'No period' },
    { value: 'last6Months', label: 'Last 6 full months' },
    { value: 'last12Months', label: 'Last 12 full months' },
];

export const PREFILL_OPTIONS = [
    { value: '', label: 'No prefill' },
    { value: 'corporate.name', label: 'Company name' },
    { value: 'corporate.gstin', label: 'GSTIN' },
    { value: 'corporate.pan', label: 'PAN' },
    { value: 'corporate.address.line', label: 'Address line' },
    { value: 'corporate.address.city', label: 'City' },
    { value: 'corporate.address.state', label: 'State' },
    { value: 'corporate.address.pinCode', label: 'PIN code' },
];

export const SPAN_OPTIONS = [
    { value: '1', label: 'Half width' },
    { value: '2', label: 'Full width' },
];

export const emptySection = (): FormSection => ({
    key: '',
    step: 'business',
    title: '',
    description: '',
});

export const emptyDocument = (): FormDocumentDefinition => ({
    documentType: '',
    step: 'documents',
    label: '',
    description: '',
    required: true,
    multiple: false,
});

export const emptyReviewGroup = (): ReviewGroup => ({ key: '', label: '', template: '' });

export const EMPTY_FIELD_EDITOR: FieldEditorValues = {
    key: '',
    label: '',
    type: 'text',
    section: '',
    required: true,
    span: '1',
    placeholder: '',
    help: '',
    pattern: '',
    patternMessage: '',
    prefillFrom: '',
    reviewLabel: '',
    reviewValue: '',
    reviewGroup: '',
    linkText: '',
    linkHrefFrom: '',
    showIfField: '',
    showIfEquals: '',
    options: [],
};

export const toFieldEditorValues = (field: FormFieldDefinition): FieldEditorValues => ({
    ...EMPTY_FIELD_EDITOR,
    key: field.key,
    label: field.label,
    type: field.type,
    section: field.section,
    required: field.required ?? false,
    span: field.span === 2 ? '2' : '1',
    placeholder: field.placeholder ?? '',
    help: field.help ?? '',
    pattern: field.pattern ?? '',
    patternMessage: field.patternMessage ?? '',
    prefillFrom: field.prefillFrom ?? '',
    reviewLabel: field.reviewLabel ?? '',
    reviewValue: field.reviewValue ?? '',
    reviewGroup: field.reviewGroup ?? '',
    linkText: field.link?.text ?? '',
    linkHrefFrom: field.link?.hrefFrom ?? field.link?.href ?? '',
    showIfField: field.showIf?.field ?? '',
    showIfEquals: field.showIf ? String(field.showIf.equals) : '',
    options: (field.options ?? []).map(option => ({ ...option })),
});

const text = (value: string) => value.trim();

export const toFieldDefinition = (values: FieldEditorValues): FormFieldDefinition => ({
    key: text(values.key),
    section: values.section,
    type: values.type,
    label: text(values.label),
    required: values.required,
    ...(OPTION_FIELD_TYPES.includes(values.type)
        ? {
              options: values.options.map(option => ({
                  value: text(option.value),
                  label: text(option.label),
              })),
          }
        : {}),
    ...(values.span === '2' ? { span: 2 as const } : {}),
    ...(text(values.placeholder) ? { placeholder: text(values.placeholder) } : {}),
    ...(text(values.help) ? { help: text(values.help) } : {}),
    ...(text(values.pattern) ? { pattern: text(values.pattern) } : {}),
    ...(text(values.pattern) && text(values.patternMessage)
        ? { patternMessage: text(values.patternMessage) }
        : {}),
    ...(values.prefillFrom ? { prefillFrom: values.prefillFrom } : {}),
    ...(text(values.reviewLabel) ? { reviewLabel: text(values.reviewLabel) } : {}),
    ...(text(values.reviewValue) ? { reviewValue: text(values.reviewValue) } : {}),
    ...(text(values.reviewGroup) ? { reviewGroup: text(values.reviewGroup) } : {}),
    ...(values.type === 'consent' && text(values.linkText) && text(values.linkHrefFrom)
        ? { link: { text: text(values.linkText), hrefFrom: text(values.linkHrefFrom) } }
        : {}),
    ...(text(values.showIfField)
        ? { showIf: { field: text(values.showIfField), equals: text(values.showIfEquals) } }
        : {}),
});

export const moveItem = <T>(list: T[], from: number, to: number): T[] => {
    if (to < 0 || to >= list.length || from === to) return list;
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
};

export const definitionOf = (detail: OnboardingFormDetail): FormDefinition => ({
    fields: detail.fields,
    requiredDocuments: detail.requiredDocuments,
    layout: detail.layout ?? {
        sections: [],
        reviewGroups: [],
        uploadRules: { accept: ['.pdf', '.jpg', '.jpeg', '.png'], maxSizeMb: 20 },
    },
});

export const summarizeDefinition = (definition: FormDefinition) =>
    `${definition.fields.length} field${definition.fields.length === 1 ? '' : 's'} · ${definition.requiredDocuments.length} document${definition.requiredDocuments.length === 1 ? '' : 's'} · ${definition.layout.sections.length} section${definition.layout.sections.length === 1 ? '' : 's'}`;

export const questionsOfSection = (definition: FormDefinition, sectionKey: string) =>
    definition.fields
        .map((field, index) => ({ field, index }))
        .filter(({ field }) => field.section === sectionKey);

export const orphanQuestions = (definition: FormDefinition) => {
    const keys = new Set(definition.layout.sections.map(section => section.key));
    return definition.fields
        .map((field, index) => ({ field, index }))
        .filter(({ field }) => !keys.has(field.section));
};

export const reorderWithin = (
    fields: FormFieldDefinition[],
    indexes: number[],
    next: FormFieldDefinition[]
): FormFieldDefinition[] => {
    const result = [...fields];
    indexes.forEach((position, order) => {
        result[position] = next[order];
    });
    return result;
};
