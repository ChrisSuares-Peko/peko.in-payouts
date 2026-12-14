import * as Yup from 'yup';

import { indianMobileRegex } from '@utils/regex';

import { textField } from './validations';

export const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export const INDIVIDUAL_PAN_PATTERN = /^[A-Z]{3}P[A-Z][0-9]{4}[A-Z]$/;

export const GOOGLE_MAPS_LINK_PATTERN =
    /^https:\/\/(maps\.app\.goo\.gl\/|goo\.gl\/maps\/|maps\.google\.(com|co\.in)\/|(www\.)?google\.(com|co\.in)\/maps)\S*$/i;

export const GOOGLE_PIN_MAX = 500;

export interface PanCheckValues {
    mobile: string;
    pan: string;
    consent: boolean;
}

export const panCheckSchema = Yup.object().shape({
    mobile: Yup.string()
        .required('Please enter the mobile number')
        .matches(indianMobileRegex, 'Please enter a valid 10-digit mobile number'),
    pan: Yup.string()
        .required('Please enter the business PAN')
        .matches(PAN_PATTERN, 'PAN must be 5 letters, 4 digits and 1 letter')
        .test(
            'business-pan',
            'Individual PANs are not accepted. Please enter the business PAN',
            value => !value || !INDIVIDUAL_PAN_PATTERN.test(value)
        ),
    consent: Yup.boolean().oneOf([true], 'Please accept the consent to continue'),
});

export interface ConstitutionValues {
    constitutionCode: string;
}

export const constitutionSchema = Yup.object().shape({
    constitutionCode: Yup.string().required('Please select your business type'),
});

export interface OtpValues {
    otp: string;
}

export const otpSchema = Yup.object().shape({
    otp: Yup.string()
        .required('Please enter the 6-digit code')
        .matches(/^\d{6}$/, 'Code must be 6 digits'),
});

export interface BusinessAddressValues {
    address: string;
    pincode: string;
    googlePin: string;
}

export const businessAddressSchema = Yup.object().shape({
    address: textField('address', 250)
        .required('Please enter the address')
        .min(10, 'Address must be at least 10 characters'),
    pincode: Yup.string()
        .required('Please enter the PIN code')
        .matches(/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code'),
    googlePin: Yup.string()
        .max(GOOGLE_PIN_MAX, `Google Maps link cannot exceed ${GOOGLE_PIN_MAX} characters`)
        .matches(GOOGLE_MAPS_LINK_PATTERN, {
            message: 'Please enter a valid Google Maps link',
            excludeEmptyString: true,
        }),
});
