import dayjs, { Dayjs } from 'dayjs';
import * as Yup from 'yup';

import { DocumentPeriod, FormDefinition, FormFieldDefinition, FormStep, FormValues } from './types';

const PERIOD_MONTHS: Record<DocumentPeriod, number> = { last6Months: 6, last12Months: 12 };

export const describePeriod = (period: DocumentPeriod, today: Dayjs = dayjs()): string => {
    const end = today.startOf('month').subtract(1, 'month');
    const start = end.subtract(PERIOD_MONTHS[period] - 1, 'month');
    if (start.year() === end.year()) return `${start.format('MMMM')} to ${end.format('MMMM YYYY')}`;
    return `${start.format('MMMM YYYY')} to ${end.format('MMMM YYYY')}`;
};

export const fillPeriod = (
    text: string | undefined,
    period: DocumentPeriod | undefined,
    today?: Dayjs
) => (text && period ? text.replace('{period}', describePeriod(period, today)) : (text ?? ''));

export const isFieldVisible = (field: FormFieldDefinition, values: FormValues) =>
    !field.showIf || values[field.showIf.field] === field.showIf.equals;

export const emptyValueFor = (field: FormFieldDefinition) => {
    if (field.type === 'consent') return false;
    if (field.type === 'checkboxGroup') return [] as string[];
    return '';
};

export const initialValuesFor = (
    definition: FormDefinition,
    prefill: FormValues = {}
): FormValues =>
    Object.fromEntries(
        definition.fields.map(field => [field.key, prefill[field.key] ?? emptyValueFor(field)])
    );

export const sectionsForStep = (definition: FormDefinition, step: FormStep) =>
    definition.layout.sections.filter(section => section.step === step);

export const fieldsForStep = (definition: FormDefinition, step: FormStep) => {
    const sectionKeys = new Set(sectionsForStep(definition, step).map(section => section.key));
    return definition.fields.filter(field => sectionKeys.has(field.section));
};

export const documentsForStep = (definition: FormDefinition, step: FormStep) =>
    definition.requiredDocuments.filter(document => document.step === step);

const hasValue = (value: unknown) =>
    Array.isArray(value) ? value.length > 0 : value !== '' && value !== undefined && value !== null;

const fieldSchema = (field: FormFieldDefinition, values: FormValues) => {
    const { label } = field;
    if (field.type === 'consent') {
        return field.required
            ? Yup.boolean().oneOf([true], `Please tick "${label}"`)
            : Yup.boolean();
    }
    if (field.type === 'checkboxGroup') {
        const schema = Yup.array().of(Yup.string());
        return field.required ? schema.min(1, `Pick at least one option for ${label}`) : schema;
    }
    let schema = Yup.string();
    if (field.required) {
        schema = schema.test('required', `${label} is required`, value => hasValue(value));
    }
    if (field.pattern) {
        const pattern = new RegExp(field.pattern);
        schema = schema.test(
            'pattern',
            field.patternMessage ?? `${label} is not in the expected format`,
            value => !hasValue(value) || pattern.test(String(value))
        );
    }
    if (field.type === 'email') {
        schema = schema.test(
            'email',
            `${label} must be a valid email`,
            value => !hasValue(value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))
        );
    }
    return isFieldVisible(field, values) ? schema : Yup.mixed().notRequired();
};

export const buildStepSchema = (definition: FormDefinition, step: FormStep, values: FormValues) =>
    Yup.object().shape(
        Object.fromEntries(
            fieldsForStep(definition, step).map(field => [field.key, fieldSchema(field, values)])
        )
    );

export const displayValueFor = (field: FormFieldDefinition, value: unknown): string => {
    if (field.type === 'consent') return value ? (field.reviewValue ?? 'Yes') : 'No';
    if (!hasValue(value)) return '-';
    if (field.type === 'checkboxGroup') {
        const labels = (value as string[]).map(
            item => field.options?.find(option => option.value === item)?.label ?? item
        );
        return labels.join(', ');
    }
    if (field.type === 'select' || field.type === 'radio') {
        return field.options?.find(option => option.value === value)?.label ?? String(value);
    }
    if (field.type === 'date') return dayjs(String(value)).format('DD MMM YYYY');
    if (field.type === 'amount')
        return `₹ ${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    return String(value);
};

export const renderGroupTemplate = (template: string, values: FormValues) =>
    template
        .replace(/\{(\w+)\}/g, (_, key: string) =>
            hasValue(values[key]) ? String(values[key]) : ''
        )
        .replace(/\s+,/g, ',')
        .replace(/,\s*,/g, ',')
        .trim();
