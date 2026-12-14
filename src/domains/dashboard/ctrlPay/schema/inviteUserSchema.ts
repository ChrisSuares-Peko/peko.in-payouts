import * as Yup from 'yup';

import { emailRegex, indianMobileRegex } from '@utils/regex';

import { textField } from './validations';

export const EMAIL_MAX_LENGTH = 100;

export const PERSON_NAME_MAX_LENGTH = 50;

export interface InviteUserValues {
    name: string;
    email: string;
    mobile: string;
    policyId: string | undefined;
    expiresInDays: number;
}

export const personNameField = textField('full name', PERSON_NAME_MAX_LENGTH)
    .required('Please enter the full name')
    .min(2, 'Full name must be at least 2 characters')
    .matches(
        /^[A-Za-z][A-Za-z .'-]*$/,
        'Full name can only contain letters, spaces, dots, apostrophes and hyphens'
    );

export const mobileField = Yup.string()
    .required('Please enter the mobile number')
    .matches(indianMobileRegex, 'Please enter a valid 10-digit mobile number');

export const policyField = Yup.string().required('Please select an expense policy');

export const inviteUserSchema = Yup.object().shape({
    name: personNameField,
    email: Yup.string()
        .required('Please enter the work email')
        .max(EMAIL_MAX_LENGTH, `Work email cannot exceed ${EMAIL_MAX_LENGTH} characters`)
        .matches(emailRegex, 'Please enter a valid work email'),
    mobile: mobileField,
    policyId: policyField,
    expiresInDays: Yup.number().required('Please select how long the invite stays open'),
});
