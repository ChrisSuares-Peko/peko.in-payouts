import * as Yup from 'yup';

import { IdentityPath } from '../utils/dscForm';

// Spaces-only counts as empty, with the same "Please enter the …" message — app convention.
const requiredText = (message: string) =>
    Yup.string()
        .required(message)
        .test('not-only-spaces', message, (value) => !value || value.trim().length > 0);

const normaliseLine = (value?: string) => (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

// Token shipping address, shared by both DSC forms (Individual doc §9.2, Company §5 Step 3).
const shippingShape = {
    addressLine1: requiredText('Please enter the address line 1'),
    // Line 2 may not repeat Line 1, ignoring case and extra spaces (doc §15).
    addressLine2: requiredText('Please enter the address line 2').test(
        'lines-differ',
        'Address line 1 and address line 2 cannot be the same',
        function linesDiffer(value) {
            return !value || normaliseLine(value) !== normaliseLine(this.parent.addressLine1);
        }
    ),
    city: requiredText('Please enter the city'),
    state: requiredText('Please enter the state'),
    pincode: Yup.string()
        .required('Please enter the pincode')
        .matches(/^\d{5,6}$/, 'Please enter a valid 5 or 6-digit pincode'),
    country: Yup.string().required('Please select the country'),
};

// Filing Type and Aadhaar are Indian-path only (doc §9.1); the path comes from the paid variant.
export const buildDscIndividualSchema = (path: IdentityPath) =>
    Yup.object().shape({
        filingType: path === 'indian' ? Yup.string().required('Please select the filing type') : Yup.string(),
        // Same rule as Payroll's employee Aadhaar.
        aadhaarNumber:
            path === 'indian'
                ? Yup.string()
                      .matches(/^\d{12}$/, 'Please enter a valid aadhaar number')
                      .required('Please enter the aadhaar number')
                : Yup.string(),
        ...shippingShape,
    });

export const dscCompanySchema = Yup.object().shape({
    salutation: Yup.string().required('Please select a salutation'),
    authorisedPersonId: Yup.string().required('Please select the authorized person'),
    ...shippingShape,
});
