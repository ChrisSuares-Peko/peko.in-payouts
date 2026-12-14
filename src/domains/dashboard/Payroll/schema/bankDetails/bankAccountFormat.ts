// One format rule for an Indian bank account, shared by the employee profile and the
// employee bulk upload. Matches payroll/src/utils/bankAccountFormat.js on the server.

// 9 to 18 digits, digits only, kept as text so leading zeros stay.
export const ACCOUNT_NUMBER_REGEX = /^\d{9,18}$/;
// 4 letters, a zero, then 6 letters or digits.
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export const ACCOUNT_NUMBER_MAX_LENGTH = 18;
export const ACCOUNT_NUMBER_MESSAGE = 'Account number must be 9 to 18 digits';
export const IFSC_MESSAGE = 'IFSC must be 4 letters, a zero, then 6 letters or digits';
