import * as Yup from 'yup';

import {
  ACCOUNT_NUMBER_MESSAGE,
  ACCOUNT_NUMBER_REGEX,
  IFSC_MESSAGE,
  IFSC_REGEX,
} from './bankAccountFormat';


export const bankSchema = Yup.object().shape({
  accountName: Yup.string()
    .required('Please enter the account holder name')
    .test(
      'no-start-whitespace',
      'Account holder name cannot start with whitespace',
      value => !value || !/^\s/.test(value)
    )
    .test(
      'no-end-whitespace',
      'Account holder name cannot end with whitespace',
      value => !value || !/\s$/.test(value)
    )
    .test(
      'no-consecutive-whitespace',
      'Account holder name cannot contain consecutive whitespaces',
      value => !value || !/\s{2,}/.test(value)
    )
    .min(3, 'Account holder name must be at least 3 characters')
    .max(100, 'Account holder name cannot exceed 100 characters'),

  accountNumber: Yup.string()
    .required('Please enter account number')
    .matches(ACCOUNT_NUMBER_REGEX, ACCOUNT_NUMBER_MESSAGE),

  bankName: Yup.string()
    .required('Please enter bank name')
    .test(
      'no-start-whitespace',
      'Bank name cannot start with whitespace',
      value => !value || !/^\s/.test(value)
    )
    .test(
      'no-end-whitespace',
      'Bank name cannot end with whitespace',
      value => !value || !/\s$/.test(value)
    )
    .test(
      'no-consecutive-whitespace',
      'Bank name cannot contain consecutive whitespaces',
      value => !value || !/\s{2,}/.test(value)
    )
    .min(3, 'Bank name must be at least 3 characters')
    .max(100, 'Bank name cannot exceed 100 characters'),

  ifscCode: Yup.string()
    .required('Please enter IFSC code')
    .matches(IFSC_REGEX, IFSC_MESSAGE),

  isDefaultAccount: Yup.boolean().default(false),
});

