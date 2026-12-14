import { checkSubServiceAccessCorporate } from '@utils/checkAccess';

export const ACCOUNTING_EXPORT_PERMISSION = {
    category: 'Reports',
    label: 'Accounting Export',
} as const;

export const hasAccountingExportPermission = () =>
    checkSubServiceAccessCorporate(
        ACCOUNTING_EXPORT_PERMISSION.category,
        ACCOUNTING_EXPORT_PERMISSION.label
    );
