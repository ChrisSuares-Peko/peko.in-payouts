import * as Yup from 'yup';

const startsWithWhitespace = (value?: string) => /^\s/.test(value ?? '');

const hasConsecutiveWhitespace = (value?: string) => /\s{2,}/.test(value ?? '');

export const serviceCategorySchema = Yup.object().shape({
    category: Yup.string()
        .required('Please select a category')
        .max(60, 'Category cannot exceed 60 characters')
        .test(
            'no-leading-whitespace',
            'Category cannot start with whitespace',
            value => !startsWithWhitespace(value)
        )
        .test(
            'no-multiple-whitespace',
            'Category cannot contain consecutive whitespaces',
            value => !hasConsecutiveWhitespace(value)
        ),
    displayName: Yup.string()
        .required('Please enter the dashboard name')
        .max(100, 'Dashboard name cannot exceed 100 characters')
        .test(
            'no-leading-whitespace',
            'Dashboard name cannot start with whitespace',
            value => !startsWithWhitespace(value)
        )
        .test(
            'no-multiple-whitespace',
            'Dashboard name cannot contain consecutive whitespaces',
            value => !hasConsecutiveWhitespace(value)
        ),
    showOnDashboard: Yup.boolean().required(),
});
