import * as Yup from 'yup';

import { getGstinStateMismatch } from '../../utils/gstStateCodes';
import { withLetterRequired, withSpaceValidation } from '../../utils/yupHelpers';

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

// Indian customer = India selected (or no country yet, for older records).
const isIndia = (country?: string) => !country || country === 'India';

export const addCustomerSchema = Yup.object()
    .shape({
        name: withLetterRequired(
            withSpaceValidation(
                Yup.string().required('Please enter the customer name'),
                'Customer name'
            )
                .min(3, 'Customer name must be at least 3 characters')
                .max(50, 'Customer name cannot exceed 50 characters'),
            'Customer name'
        ),

        personOfContact: withLetterRequired(
            withSpaceValidation(Yup.string().optional(), 'Person of contact')
                .test(
                    'min-length',
                    'Person of contact must be at least 3 characters',
                    v => !v || v.length >= 3
                )
                .max(50, 'Person of contact cannot exceed 50 characters'),
            'Person of contact'
        ),

        // Indian customers: a GSTIN. Foreign customers: any Tax ID / VAT number.
        gstin: Yup.string()
            .optional()
            .when('primaryCountry', {
                is: isIndia,
                then: schema =>
                    schema.test('valid-gstin', 'Please enter a valid GST number', v => {
                        if (!v) return true;
                        if (v.length !== 15) return false;
                        return GSTIN_PATTERN.test(v);
                    }),
                otherwise: schema => schema,
            }),

        phoneNumber: Yup.string()
            .required('Please enter the customer mobile number')
            .when('primaryCountry', {
                is: isIndia,
                then: schema =>
                    // Same as Invoicing: any 10 digits.
                    schema.matches(/^[0-9]{10}$/, 'Please enter a valid 10-digit mobile number'),
                otherwise: schema =>
                    schema.matches(/^[0-9+\-\s]{6,15}$/, 'Please enter a valid mobile number'),
            }),

        email: Yup.string().optional().email('Please enter a valid email'),

        upiId: Yup.string().trim(),

        notes: Yup.string().optional().max(500, 'Notes cannot exceed 500 characters'),

        // Same as Invoicing: an address or city made only of numbers / symbols is allowed.
        primaryAddress: withSpaceValidation(
            Yup.string().required('Please enter the customer address'),
            'Customer address'
        )
            .min(3, 'Customer address must be at least 3 characters')
            .max(100, 'Customer address cannot exceed 100 characters'),

        primaryCity: withSpaceValidation(
            Yup.string().required('Please enter the city name'),
            'City name'
        )
            .min(3, 'City name must be at least 3 characters')
            .max(50, 'City name cannot exceed 50 characters'),

        primaryState: Yup.string()
            .required('Please select the state')
            .max(50, 'State cannot exceed 50 characters'),

        primaryPincode: Yup.string()
            .required('Please enter the postal code')
            .when('primaryCountry', {
                is: isIndia,
                then: schema => schema.matches(/^[0-9]{6}$/, 'PIN code must be exactly 6 digits'),
                otherwise: schema =>
                    schema.matches(/^[0-9]{3,12}$/, 'Postal code must contain only numbers'),
            }),

        primaryCountry: Yup.string().required('Country is required'),

        currency: Yup.string().required('Please select the currency'),

        shippingSameAsPrimary: Yup.boolean(),

        shippingAddress: withSpaceValidation(Yup.string().optional(), 'Customer address')
            .test(
                'min-length',
                'Customer address must be at least 3 characters',
                v => !v || v.length >= 3
            )
            .max(100, 'Customer address cannot exceed 100 characters'),

        shippingCity: withSpaceValidation(Yup.string().optional(), 'City name')
            // Optional field: blank is allowed, same as Invoicing (.min would reject "").
            .test('min-length', 'City name must be at least 3 characters', v => !v || v.length >= 3)
            .max(50, 'City name cannot exceed 50 characters'),

        shippingState: Yup.string().optional().max(50, 'State cannot exceed 50 characters'),

        shippingPincode: Yup.string()
            .optional()
            .when('shippingCountry', {
                is: isIndia,
                then: schema =>
                    schema.matches(/^[0-9]{6}$/, {
                        message: 'PIN code must be exactly 6 digits',
                        excludeEmptyString: true,
                    }),
                otherwise: schema =>
                    schema.matches(/^[0-9]{3,12}$/, {
                        message: 'Postal code must contain only numbers',
                        excludeEmptyString: true,
                    }),
            }),

        shippingCountry: Yup.string().optional(),
    })
    .test('gstin-state-match', '', function validateGstinState(values) {
        // Indian customers: the GSTIN's first 2 digits must be the primary state's code.
        if (
            !isIndia(values?.primaryCountry) ||
            !values?.gstin ||
            !GSTIN_PATTERN.test(values.gstin)
        ) {
            return true;
        }
        const mismatch = getGstinStateMismatch(values.gstin, values.primaryState);
        return mismatch ? this.createError({ path: 'primaryState', message: mismatch }) : true;
    });
