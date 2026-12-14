import * as Yup from 'yup';

import { DocumentTextValues } from '../types/settings';
import { getPrefixError } from '../utils/documentNumber';
import { withNoPlaceholder } from '../utils/yupHelpers';

export const settingsSchema = Yup.object().shape({
    autoUpdateDocNumber: Yup.boolean(),
    autoAddItemsToCatalog: Yup.boolean(),
    gstPercent: Yup.string(),
    currency: Yup.string(),
    paymentMode: Yup.string(),
    defaultDueDays: Yup.number()
        .min(1, 'Default due days must be at least 1')
        .max(365, 'Default due days cannot exceed 365')
        .integer('Default due days must be a whole number'),
    documentPrefixes: Yup.object()
        .test(
            'valid-prefixes',
            'Prefixes must be strings',
            val => !val || Object.values(val).every(v => typeof v === 'string')
        )
        // Rule 46(b) — letters, digits, '-' and '/', max 12 so prefix + serial fits in 16.
        // The prefix being edited is reported first; another type's bad prefix names its type.
        .test('prefix-format', function validatePrefixes(val) {
            const prefixes = (val ?? {}) as Record<string, string>;
            const selected = this.parent?.selectedDocumentType as string | undefined;
            const order = [
                ...(selected ? [selected] : []),
                ...Object.keys(prefixes).filter(k => k !== selected),
            ];
            const badType = order.find(type => getPrefixError(prefixes[type]));
            if (!badType) return true;
            const error = getPrefixError(prefixes[badType]) as string;
            return this.createError({
                path: `documentPrefixes.${badType}`,
                message: badType === selected ? error : `${badType} prefix: ${error}`,
            });
        }),
    // Each document type's Terms & Notes: no unfilled placeholder like "[City]". The type being
    // edited is reported first; another type's problem names its type.
    documentTexts: Yup.object().test('texts-placeholders', function validateTexts(val) {
        const texts = (val ?? {}) as Record<string, DocumentTextValues>;
        const selected = this.parent?.selectedDocumentType as string | undefined;
        const order = [
            ...(selected && texts[selected] ? [selected] : []),
            ...Object.keys(texts).filter(k => k !== selected),
        ];
        const fieldSchema = withNoPlaceholder(Yup.string().trim());
        const errorFor = (type: string, field: 'termsAndConditions' | 'notes') => {
            try {
                fieldSchema.validateSync(texts[type]?.[field] ?? '');
                return null;
            } catch (err) {
                return (err as Yup.ValidationError).message;
            }
        };
        const problem = order
            .flatMap(type =>
                (['termsAndConditions', 'notes'] as const).map(field => ({
                    type,
                    field,
                    message: errorFor(type, field),
                }))
            )
            .find(p => p.message);
        if (!problem) return true;
        const label = problem.field === 'notes' ? 'Notes' : 'Terms';
        return this.createError({
            path: `documentTexts.${problem.type}.${problem.field}`,
            message:
                problem.type === selected
                    ? (problem.message ?? '')
                    : `${problem.type} ${label}: ${problem.message ?? ''}`,
        });
    }),
});
