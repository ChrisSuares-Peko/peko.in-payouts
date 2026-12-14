import * as Yup from 'yup';

import { indianMobileRegex } from '@utils/regex';

export const noSurroundingSpaces = (label: string) =>
    Yup.string()
        .test(
            'no-leading-space',
            `${label} cannot start with a blank space`,
            v => !v || !/^\s/.test(v)
        )
        .test(
            'no-trailing-space',
            `${label} cannot end with a blank space`,
            v => !v || !/\s$/.test(v)
        )
        .test(
            'no-consecutive-spaces',
            `${label} cannot contain consecutive blank spaces`,
            v => !v || !/\s{2,}/.test(v)
        );

// The onboarding bank step is optional: an all-empty form counts as skipped, but once any core field
// is filled the rest are needed too, so a half-filled (unpayable) account is never saved.
const BANK_CORE_FIELDS = ['accountName', 'bankName', 'accountNumber', 'ifscCode'] as const;

const isBankStarted = (parent: Record<string, unknown>) =>
    BANK_CORE_FIELDS.some(key => String(parent?.[key] ?? '').trim() !== '');

// Empty input becomes undefined so the length/format checks below skip it instead of failing on ''.
const emptyToUndefined = (value?: string) => (value === '' ? undefined : value);

const requiredOnceBankStarted = (schema: Yup.StringSchema, message: string) =>
    schema.test('required-once-bank-started', message, function requiredOnceStarted(value) {
        return !isBankStarted(this.parent) || !!value?.trim();
    });

export const onboardingBankSchema = Yup.object().shape({
    accountName: requiredOnceBankStarted(
        noSurroundingSpaces('Account holder name')
            .transform(emptyToUndefined)
            .min(3, 'Account holder name must be at least 3 characters')
            .max(100, 'Account holder name cannot exceed 100 characters'),
        'Please enter the account holder name'
    ),
    bankName: requiredOnceBankStarted(
        noSurroundingSpaces('Bank name')
            .transform(emptyToUndefined)
            .min(3, 'Bank name must be at least 3 characters'),
        'Please enter your bank name'
    ),
    accountNumber: requiredOnceBankStarted(
        Yup.string()
            .transform(emptyToUndefined)
            .matches(/^\d+$/, 'Account number must contain only digits')
            .min(9, 'Account number must be at least 9 digits')
            .max(18, 'Account number cannot be more than 18 digits'),
        'Please enter your account number'
    ),
    // Indian IFSC format: 4 letters, a 0, then 6 alphanumeric characters.
    ifscCode: requiredOnceBankStarted(
        Yup.string()
            .transform(value => (value ? value.replace(/\s+/g, '').toUpperCase() : value))
            .transform(emptyToUndefined)
            .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Please enter a valid IFSC code'),
        'Please enter your IFSC code'
    ),
    upiId: Yup.string()
        .matches(/^[\w.-]+@[\w]+$/, {
            message: 'Please enter a valid UPI ID (e.g., username@paytm)',
            excludeEmptyString: true,
        })
        .optional(),
});

export const onboardingEmergencySchema = Yup.object().shape({
    fullName: noSurroundingSpaces("Contact's full name")
        .min(3, "Contact's full name must be at least 3 characters")
        .required("Please enter the contact's full name"),
    relationship: noSurroundingSpaces('Relationship')
        .test(
            'min-length',
            'Relationship must be at least 3 characters',
            v => !v || v.trim().length >= 3
        )
        .nullable(),
    phone: Yup.string()
        .required("Please enter the contact's phone number")
        .matches(indianMobileRegex, 'Please enter a valid 10-digit mobile number starting with 6–9')
        .test(
            'not-all-same',
            'Mobile number is invalid',
            value => !value || !/^(\d)\1+$/.test(value)
        ),
});
