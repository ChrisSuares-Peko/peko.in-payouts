import * as Yup from 'yup';

import { OPTION_FIELD_TYPES } from '../../utils/postpaid/formBuilder';

const KEY = /^[a-zA-Z][a-zA-Z0-9]*$/;
const EXTENSION = /^\.[a-z0-9]+$/;
const KEY_MESSAGE = 'Use letters and numbers only, starting with a letter';

const key = (what: string) =>
    Yup.string().trim().required(`Enter the ${what}`).matches(KEY, KEY_MESSAGE);

const uniqueBy =
    <T>(pick: (item: T) => string | undefined, message: string) =>
    (items?: T[]) => {
        const keys = (items ?? []).map(item => pick(item)?.trim().toLowerCase()).filter(Boolean);
        return new Set(keys).size === keys.length ? true : new Yup.ValidationError(message);
    };

const isRegex = (value?: string) => {
    if (!value) return true;
    try {
        RegExp(value);
        return true;
    } catch {
        return false;
    }
};

const optionSchema = Yup.object().shape({
    value: Yup.string().trim().required('Enter the option value'),
    label: Yup.string().trim().required('Enter the option label'),
});

export const fieldEditorSchema = Yup.object().shape({
    key: key('field key'),
    label: Yup.string()
        .trim()
        .required('Enter the label')
        .max(500, 'Keep the label under 500 characters'),
    type: Yup.string().required('Pick the field type'),
    section: Yup.string().required('Pick the section'),
    pattern: Yup.string().test('regex', 'The pattern is not a valid regular expression', isRegex),
    options: Yup.array().when('type', {
        is: (type: string) => OPTION_FIELD_TYPES.includes(type as never),
        then: schema =>
            schema
                .of(optionSchema)
                .min(1, 'Add at least one option')
                .test(
                    'unique-options',
                    'Each option value can appear only once',
                    uniqueBy(option => option.value, 'Each option value can appear only once')
                ),
    }),
    showIfEquals: Yup.string().when('showIfField', {
        is: (field: string) => Boolean(field?.trim()),
        then: schema => schema.trim().required('Enter the value the other field must have'),
    }),
});

const sectionSchema = Yup.object().shape({
    key: key('section key'),
    step: Yup.string().required('Pick the step'),
    title: Yup.string().trim().required('Enter the section title'),
});

const documentSchema = Yup.object().shape({
    documentType: key('document key'),
    step: Yup.string().required('Pick the step'),
    label: Yup.string().trim().required('Enter the document label'),
});

const reviewGroupSchema = Yup.object().shape({
    key: key('group key'),
    label: Yup.string().trim().required('Enter the group label'),
    template: Yup.string().trim().required('Enter the template, for example {addressLine}, {city}'),
});

const postpaidFormSchema = Yup.object().shape({
    fields: Yup.array()
        .min(1, 'Add at least one field')
        .test(
            'unique-keys',
            'Each field key can appear only once',
            uniqueBy((field: { key: string }) => field.key, 'Each field key can appear only once')
        )
        .test(
            'known-sections',
            'Every field must sit in a section that exists',
            function knownSections(fields) {
                const sections = new Set(
                    ((this.parent.layout?.sections ?? []) as { key: string }[]).map(
                        section => section.key
                    )
                );
                return (fields ?? []).every((field: { section: string }) =>
                    sections.has(field.section)
                );
            }
        ),
    requiredDocuments: Yup.array()
        .of(documentSchema)
        .test(
            'unique-documents',
            'Each document key can appear only once',
            uniqueBy(
                (document: { documentType: string }) => document.documentType,
                'Each document key can appear only once'
            )
        ),
    layout: Yup.object().shape({
        sections: Yup.array()
            .of(sectionSchema)
            .min(1, 'Add at least one section')
            .test(
                'unique-sections',
                'Each section key can appear only once',
                uniqueBy(
                    (section: { key: string }) => section.key,
                    'Each section key can appear only once'
                )
            ),
        reviewGroups: Yup.array()
            .of(reviewGroupSchema)
            .test(
                'unique-groups',
                'Each group key can appear only once',
                uniqueBy(
                    (group: { key: string }) => group.key,
                    'Each group key can appear only once'
                )
            ),
        uploadRules: Yup.object().shape({
            accept: Yup.array()
                .of(Yup.string().matches(EXTENSION, 'Extensions look like .pdf'))
                .min(1, 'Allow at least one file type'),
            maxSizeMb: Yup.number()
                .typeError('Enter the size in MB')
                .integer('Whole megabytes only')
                .min(1, 'At least 1 MB')
                .max(20, 'At most 20 MB'),
        }),
    }),
});

export const createFormSchema = Yup.object().shape({
    name: Yup.string()
        .trim()
        .required('Enter a name')
        .max(100, 'Keep the name under 100 characters'),
});

export default postpaidFormSchema;
