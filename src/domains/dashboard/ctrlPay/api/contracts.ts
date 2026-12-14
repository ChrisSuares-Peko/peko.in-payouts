import { CtrlPayRequestError } from './errors';
import { GENERIC_ERROR_MESSAGE } from '../utils/constants';

type Guard = (value: unknown) => boolean;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isAmount = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value);

const isOptionalAmount = (value: unknown): boolean => value === null || isAmount(value);

const isRecordList = (value: unknown): boolean => Array.isArray(value) && value.every(isRecord);

const isDailyLimit = (value: unknown): boolean =>
    isRecord(value) &&
    isAmount(value.amountLeft) &&
    isAmount(value.countLeft) &&
    [value.amountCap, value.countCap].every(cap => cap === undefined || isOptionalAmount(cap));

const isOptionalPolicy = (value: unknown): boolean =>
    value === undefined ||
    value === null ||
    (isRecord(value) &&
        ['perTransaction', 'monthly', 'monthSpent', 'noteAbove'].every(key =>
            isOptionalAmount(value[key])
        ));

export const isWalletOverview: Guard = value => {
    if (!isRecord(value) || !isRecord(value.dailyLimits)) return false;
    const { dailyLimits } = value;
    return (
        isAmount(value.balance) &&
        ['loadedThisMonth', 'loadedTotal', 'loadCount', 'whitelistedAccountCount'].every(key =>
            isOptionalAmount(value[key])
        ) &&
        isDailyLimit(dailyLimits.newPayees) &&
        isDailyLimit(dailyLimits.savedPayees) &&
        isOptionalPolicy(value.policyLimits)
    );
};

export const isTransactionPage: Guard = value =>
    isRecord(value) && isAmount(value.total) && isRecordList(value.rows);

export const isTransactionList: Guard = isRecordList;

export const isStatement: Guard = value =>
    isRecord(value) &&
    ['openingBalance', 'moneyIn', 'moneyOut', 'closingBalance'].every(key =>
        isAmount(value[key])
    ) &&
    isRecordList(value.rows);

export const isAccountList: Guard = isRecordList;

export const isOptionalRecord: Guard = value => value === null || isRecord(value);

export const isOnboardingStatus: Guard = value =>
    isRecord(value) &&
    typeof value.connected === 'boolean' &&
    (value.application === null || isRecord(value.application));

export const isChecklist: Guard = value =>
    isRecord(value) &&
    isRecord(value.panCard) &&
    isRecordList(value.entityDocuments) &&
    isRecord(value.ovd) &&
    isRecord(value.ovdBack);

export const isConsentCheck: Guard = value =>
    isRecord(value) &&
    typeof value.required === 'boolean' &&
    (value.required === false ||
        (isRecord(value.consent) &&
            typeof value.consent.masterName === 'string' &&
            typeof value.consent.text === 'string'));

const isText = (value: unknown): value is string => typeof value === 'string';

const isOptionalText = (value: unknown): boolean => value === null || isText(value);

const isPolicy = (value: unknown): boolean =>
    isRecord(value) &&
    isText(value.id) &&
    isText(value.name) &&
    typeof value.draft === 'boolean' &&
    typeof value.active === 'boolean' &&
    isOptionalAmount(value.perTransactionLimit) &&
    isOptionalAmount(value.monthlyLimit) &&
    ['noteAbove', 'receiptAbove', 'autoApproveBelow', 'memberCount'].every(key =>
        isAmount(value[key])
    ) &&
    typeof value.allMerchantCategories === 'boolean' &&
    isRecordList(value.merchantCategories);

const isMember = (value: unknown): boolean =>
    isRecord(value) &&
    isText(value.id) &&
    isText(value.email) &&
    isText(value.name) &&
    isText(value.status) &&
    typeof value.accepted === 'boolean' &&
    ['mobile', 'policyId', 'vpa', 'inviteExpiresAt'].every(key => isOptionalText(value[key]));

export const isPolicyList: Guard = value => Array.isArray(value) && value.every(isPolicy);

export const isMemberList: Guard = value => Array.isArray(value) && value.every(isMember);

export const isOptionList: Guard = value =>
    Array.isArray(value) &&
    value.every(option => isRecord(option) && isText(option.value) && isText(option.label));

export const expectShape =
    <T>(guard: Guard) =>
    (value: unknown): T => {
        if (!guard(value)) throw new CtrlPayRequestError(GENERIC_ERROR_MESSAGE);
        return value as T;
    };
