export const ACCOUNTING_EXPORT_TAB_KEY = '5';

export const ACCOUNTING_EXPORT_TAB_SLUG = 'accounting-export';

export const OAUTH_RETURN_PARAMS = {
    integration: 'integration',
    result: 'result',
    reason: 'reason',
} as const;

export type OAuthReturnResult = 'connected' | 'select-org' | 'failed';
