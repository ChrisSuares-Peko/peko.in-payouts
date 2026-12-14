import * as Yup from 'yup';

export const PAYMENT_DAYS_MIN = 15;
export const PAYMENT_DAYS_MAX = 28;
export const RETRY_DAYS_MAX = 5;

export const SERVICE_KEY_PATTERN = /^[a-zA-Z][a-zA-Z0-9_-]*$/;

export const PAYMENT_DAYS_MESSAGE = `Days to pay must be a whole number from ${PAYMENT_DAYS_MIN} to ${PAYMENT_DAYS_MAX}, so every bill leaves at least two weeks to pay.`;
export const GRACE_DAYS_MESSAGE = 'The grace days must be a whole number of 0 or more.';
export const GRACE_AFTER_RETRY_MESSAGE = 'The grace days must be more than the last retry day.';
export const RETRY_DAYS_MESSAGE = `The retry days must be up to ${RETRY_DAYS_MAX} different whole numbers of 1 or more.`;
export const ELIGIBLE_SERVICES_MESSAGE =
    'The eligible services must be a list of different service keys.';
export const APPROVAL_LIMIT_MESSAGE = 'The approval limit must be a number of 0 or more.';
export const LATE_FEE_MESSAGE = 'The late fee must be a number of 0 or more, or empty.';
export const PAYMENT_METHODS_MESSAGE = 'Enable at least one way to pay bills.';
export const BANK_ACCOUNT_MESSAGE =
    'Fill in the account name, a 9 to 18 digit account number, the IFSC and the bank, or leave all of them empty.';

export const SERVICE_LIMIT_SERVICE_MESSAGE = 'Choose the service this limit is for.';
export const SERVICE_LIMIT_DUPLICATE_MESSAGE = 'Each service can have one limit row only.';
export const SERVICE_LIMIT_AMOUNT_MESSAGE = 'Enter an amount above 0, or leave it empty.';
export const SERVICE_LIMIT_SHARE_MESSAGE =
    'Enter a whole percent from 1 to 100, or leave it empty.';
export const SERVICE_LIMIT_EMPTY_MESSAGE =
    'Set at least one cap for this service, or remove the row.';
export const NEW_ACCOUNT_MESSAGE =
    'Set the period (1 to 365 days) and the share (1 to 100 percent), or leave both empty.';

export const IFSC_PATTERN = /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/;
export const ACCOUNT_NUMBER_PATTERN = /^\d{9,18}$/;

const BANK_FIELDS = ['bankAccountName', 'bankAccountNumber', 'bankIfsc', 'bankName', 'bankBranch'];

const anyBankFieldFilled = (parent: Record<string, unknown>) =>
    BANK_FIELDS.some(field => String(parent?.[field] ?? '').trim() !== '');

const isWholeNumber = (value?: string) => !!value && /^\d+$/.test(value);
const isMoney = (value?: string) => !value || /^\d+(\.\d{1,2})?$/.test(value);
const isCap = (value?: string) => !value || (isMoney(value) && Number(value) > 0);
const isWholeBetween = (value: string | undefined, min: number, max: number) =>
    isWholeNumber(value) && Number(value) >= min && Number(value) <= max;
const isShare = (value?: string) => !value || isWholeBetween(value, 1, 100);

const serviceLimitRowSchema = Yup.object().shape({
    service: Yup.string()
        .required(SERVICE_LIMIT_SERVICE_MESSAGE)
        .matches(SERVICE_KEY_PATTERN, SERVICE_LIMIT_SERVICE_MESSAGE),
    perTransaction: Yup.string()
        .test('cap', SERVICE_LIMIT_AMOUNT_MESSAGE, isCap)
        .test('some-cap', SERVICE_LIMIT_EMPTY_MESSAGE, function someCap() {
            const { perTransaction, perDay, shareOfLimit } = this.parent;
            return Boolean(perTransaction || perDay || shareOfLimit);
        }),
    perDay: Yup.string().test('cap', SERVICE_LIMIT_AMOUNT_MESSAGE, isCap),
    shareOfLimit: Yup.string().test('share', SERVICE_LIMIT_SHARE_MESSAGE, isShare),
});

const noRamp = (parent: Record<string, unknown>) =>
    !String(parent?.newAccountDays ?? '').trim() && !String(parent?.newAccountShare ?? '').trim();

const postpaidSettingsSchema = Yup.object().shape({
    paymentDays: Yup.string()
        .required(PAYMENT_DAYS_MESSAGE)
        .test('whole-number', PAYMENT_DAYS_MESSAGE, isWholeNumber)
        .test(
            'in-range',
            PAYMENT_DAYS_MESSAGE,
            value => Number(value) >= PAYMENT_DAYS_MIN && Number(value) <= PAYMENT_DAYS_MAX
        ),
    graceDays: Yup.string()
        .required(GRACE_DAYS_MESSAGE)
        .test('whole-number', GRACE_DAYS_MESSAGE, isWholeNumber),
    // Autopay is not offered for now; the retry rule stays here for when it returns.
    // .test('after-last-retry', GRACE_AFTER_RETRY_MESSAGE, function afterLastRetry(value) {
    //     const retryDays: string[] = this.parent.retryDays ?? [];
    //     if (!retryDays.length) return true;
    //     return Number(value) > Math.max(...retryDays.map(Number));
    // }),
    retryDays: Yup.array()
        .of(Yup.string().test('retry-day', RETRY_DAYS_MESSAGE, isWholeNumber))
        .max(RETRY_DAYS_MAX, RETRY_DAYS_MESSAGE),
    eligibleServices: Yup.array().of(
        Yup.string().matches(SERVICE_KEY_PATTERN, ELIGIBLE_SERVICES_MESSAGE)
    ),
    approvalLimit: Yup.string()
        .required(APPROVAL_LIMIT_MESSAGE)
        .test('money', APPROVAL_LIMIT_MESSAGE, isMoney),
    lateFee: Yup.string().test('money', LATE_FEE_MESSAGE, isMoney),
    paymentMethods: Yup.array().of(Yup.string()).min(1, PAYMENT_METHODS_MESSAGE),
    bankAccountName: Yup.string().test('bank-name', BANK_ACCOUNT_MESSAGE, function bankName(value) {
        return !anyBankFieldFilled(this.parent) || Boolean(value?.trim());
    }),
    bankAccountNumber: Yup.string().test(
        'bank-number',
        BANK_ACCOUNT_MESSAGE,
        function bankNumber(value) {
            return !anyBankFieldFilled(this.parent) || ACCOUNT_NUMBER_PATTERN.test(value ?? '');
        }
    ),
    bankIfsc: Yup.string().test('bank-ifsc', BANK_ACCOUNT_MESSAGE, function bankIfsc(value) {
        return !anyBankFieldFilled(this.parent) || IFSC_PATTERN.test((value ?? '').trim());
    }),
    bankName: Yup.string().test('bank-bank', BANK_ACCOUNT_MESSAGE, function bankBank(value) {
        return !anyBankFieldFilled(this.parent) || Boolean(value?.trim());
    }),
    bankBranch: Yup.string().max(100, BANK_ACCOUNT_MESSAGE),
    serviceLimits: Yup.array()
        .of(serviceLimitRowSchema)
        .test('one-row-per-service', SERVICE_LIMIT_DUPLICATE_MESSAGE, rows => {
            const services = (rows ?? []).map(row => row?.service).filter(Boolean);
            return new Set(services).size === services.length;
        }),
    newAccountDays: Yup.string().test('ramp-days', NEW_ACCOUNT_MESSAGE, function rampDays(value) {
        return noRamp(this.parent) || isWholeBetween(value, 1, 365);
    }),
    newAccountShare: Yup.string().test(
        'ramp-share',
        NEW_ACCOUNT_MESSAGE,
        function rampShare(value) {
            return noRamp(this.parent) || isWholeBetween(value, 1, 100);
        }
    ),
});

export default postpaidSettingsSchema;
