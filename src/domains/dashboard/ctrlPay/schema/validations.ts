import * as Yup from 'yup';

const capitalise = (label: string): string => label.charAt(0).toUpperCase() + label.slice(1);

export const textField = (label: string, max: number) =>
    Yup.string()
        .test(
            'no-leading-whitespace',
            `${capitalise(label)} cannot start with whitespace`,
            value => !value || !/^\s/.test(value)
        )
        .test(
            'no-multiple-whitespace',
            `${capitalise(label)} cannot contain consecutive whitespaces`,
            value => !value || !/\s{2,}/.test(value)
        )
        .max(max, `${capitalise(label)} cannot exceed ${max} characters`);

export const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export const ACCOUNT_NUMBER_PATTERN = /^\d{9,18}$/;

export const ACCOUNT_NAME_PATTERN = /^[A-Za-z0-9 .&'()/-]+$/;

export const ACCOUNT_NAME_SPECIAL_CHARACTERS = [' ', '.', '&', "'", '(', ')', '/', '-'];
