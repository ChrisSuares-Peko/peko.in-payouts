import * as Yup from 'yup';

import { textField } from './validations';
import { MAX_POLICY_AMOUNT } from '../utils/constants';
import { formatInrWhole } from '../utils/format';

export const POLICY_NAME_MAX_LENGTH = 50;

export const POLICY_DESCRIPTION_MAX_LENGTH = 140;

export interface ExpensePolicyValues {
    name: string;
    description: string;
    perTransactionLimit: string;
    monthlyLimit: string;
    noteAbove: string;
    receiptAbove: string;
    autoApproveBelow: string;
}

const capitalise = (label: string): string => label.charAt(0).toUpperCase() + label.slice(1);

const maxAmountMessage = (label: string) =>
    `${capitalise(label)} cannot exceed ${formatInrWhole(MAX_POLICY_AMOUNT)}`;

const limitField = (label: string) =>
    Yup.number()
        .typeError(`Please enter the ${label}`)
        .required(`Please enter the ${label}`)
        .test(
            'greater-than-zero',
            `${capitalise(label)} must be greater than 0`,
            value => value === undefined || value > 0
        )
        .max(MAX_POLICY_AMOUNT, maxAmountMessage(label));

const thresholdField = (label: string) =>
    Yup.number()
        .transform((value, original) => (original === '' ? undefined : value))
        .typeError(`Please enter the ${label}`)
        .max(MAX_POLICY_AMOUNT, maxAmountMessage(label));

export const expensePolicySchema = Yup.object().shape({
    name: textField('policy name', POLICY_NAME_MAX_LENGTH)
        .required('Please enter the policy name')
        .min(2, 'Policy name must be at least 2 characters')
        .matches(
            /^[A-Za-z0-9 &()_.,'/-]+$/,
            "Policy name can only contain letters, numbers, spaces and & ( ) _ . , ' / -"
        ),
    description: textField('description', POLICY_DESCRIPTION_MAX_LENGTH),
    perTransactionLimit: limitField('per transaction limit').test(
        'within-monthly-limit',
        'Per transaction limit cannot exceed the monthly limit',
        (value, context) => {
            const monthlyLimit = Number(context.parent.monthlyLimit);
            return value === undefined || !monthlyLimit || value <= monthlyLimit;
        }
    ),
    monthlyLimit: limitField('monthly limit'),
    noteAbove: thresholdField('note threshold'),
    receiptAbove: thresholdField('receipt threshold'),
    autoApproveBelow: thresholdField('auto-approve threshold'),
});
