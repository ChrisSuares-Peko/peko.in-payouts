import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import * as Yup from 'yup';

import type { KybFormField } from '../types/kybTypes';

dayjs.extend(customParseFormat);

export const KYB_DATE_FORMAT = 'DD/MM/YYYY';

const EARLIEST_DATE = dayjs('1800-01-01');

const parseKybDate = (value: string) => {
    const date = dayjs(value, KYB_DATE_FORMAT, true);
    return date.isValid() && !date.isBefore(EARLIEST_DATE, 'day') ? date : null;
};

const dateSchema = (field: KybFormField, base: Yup.StringSchema) =>
    base
        .test('valid-date', field.messages.invalid, value => !value || parseKybDate(value) !== null)
        .test(
            'not-in-future',
            field.messages.future,
            value => !field.notAfterToday || !value || !parseKybDate(value)?.isAfter(dayjs(), 'day')
        );

const selectSchema = (field: KybFormField, base: Yup.StringSchema) =>
    base.test(
        'valid-option',
        field.messages.invalid,
        value => !value || field.options.some(option => option.value === value)
    );

const textSchema = (field: KybFormField, base: Yup.StringSchema) => {
    let schema = base.test(
        'no-leading-whitespace',
        field.messages.whitespace,
        value => !value || !/^\s/.test(value)
    );
    if (field.type === 'text') {
        schema = schema.test(
            'no-multiple-whitespace',
            field.messages.consecutiveWhitespace,
            value => !value || !/\s{2,}/.test(value)
        );
    }
    if (field.maxLength && field.messages.max) {
        schema = schema.max(field.maxLength, field.messages.max);
    }
    if (field.pattern && field.messages.pattern) {
        schema = schema.matches(new RegExp(field.pattern.source, field.pattern.flags), {
            message: field.messages.pattern,
            excludeEmptyString: true,
        });
    }
    return schema;
};

const fieldTypeSchema = (field: KybFormField) => {
    const base = Yup.string();
    if (field.type === 'date') return dateSchema(field, base);
    if (field.type === 'select') return selectSchema(field, base);
    return textSchema(field, base);
};

const kybFieldSchema = (field: KybFormField) => {
    const schema = fieldTypeSchema(field);
    return field.required ? schema.required(field.messages.required) : schema;
};

export const kybFieldsSchema = (fields: KybFormField[]) =>
    Yup.object().shape(
        Object.fromEntries(fields.map(field => [field.name, kybFieldSchema(field)]))
    );
