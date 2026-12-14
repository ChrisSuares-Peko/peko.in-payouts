import * as Yup from 'yup';

import {
    ACCOUNT_NAME_PATTERN,
    ACCOUNT_NUMBER_PATTERN,
    IFSC_PATTERN,
    textField,
} from './validations';

export interface AddBankAccountValues {
    accountName: string;
    accountNumber: string;
    confirmAccountNumber: string;
    ifsc: string;
}

export const addBankAccountSchema = Yup.object().shape({
    accountName: textField('account holder name', 100)
        .required('Please enter the account holder name')
        .matches(
            ACCOUNT_NAME_PATTERN,
            "Account holder name can only contain letters, numbers, spaces and . & ' ( ) / -"
        ),
    accountNumber: Yup.string()
        .required('Please enter the account number')
        .matches(ACCOUNT_NUMBER_PATTERN, 'Please enter a valid account number of 9 to 18 digits'),
    confirmAccountNumber: Yup.string()
        .required('Please re-enter the account number')
        .oneOf([Yup.ref('accountNumber')], 'Account numbers do not match'),
    ifsc: Yup.string()
        .required('Please enter the IFSC')
        .matches(IFSC_PATTERN, 'Please enter a valid IFSC (e.g. HDFC0000240)'),
});
