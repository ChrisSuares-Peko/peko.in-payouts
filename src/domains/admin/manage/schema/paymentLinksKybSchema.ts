import * as Yup from 'yup';

export const REJECTION_REASON_MIN = 10;

export const REJECTION_REASON_MAX = 500;

export const API_KEY_MAX = 64;

const apiKeyField = (label: string, fieldName: string) =>
    Yup.string()
        .required(`Please enter the ${fieldName}`)
        .test('no-whitespace', `${label} cannot contain whitespace`, value => !/\s/.test(value))
        .max(API_KEY_MAX, `${label} cannot exceed ${API_KEY_MAX} characters`);

export const paymentLinksKybDecisionSchema = Yup.object().shape({
    status: Yup.string().required('Please select a status'),
    rejectionReason: Yup.string().when('status', {
        is: 'REJECTED',
        then: schema =>
            schema
                .required('Please enter the rejection reason')
                .test(
                    'no-leading-whitespace',
                    'Rejection reason cannot start with whitespace',
                    value => !/^\s/.test(value)
                )
                .test(
                    'no-trailing-whitespace',
                    'Rejection reason cannot end with whitespace',
                    value => !/\s$/.test(value)
                )
                .test(
                    'no-multiple-whitespace',
                    'Rejection reason cannot contain consecutive whitespaces',
                    value => !/\s{2,}/.test(value)
                )
                .min(
                    REJECTION_REASON_MIN,
                    `Rejection reason must be at least ${REJECTION_REASON_MIN} characters`
                )
                .max(
                    REJECTION_REASON_MAX,
                    `Rejection reason cannot exceed ${REJECTION_REASON_MAX} characters`
                ),
        otherwise: schema => schema.notRequired(),
    }),
});

export const paymentLinksKybCredentialsSchema = Yup.object().shape({
    keyId: apiKeyField('Key ID', 'key ID'),
    keySecret: apiKeyField('Key secret', 'key secret'),
});
