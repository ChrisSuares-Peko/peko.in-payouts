import { DEFAULT_DOCUMENT_PREFIXES } from '../constants/settings';
import {
    BusinessDetailsValues,
    DocumentPrefixItem,
    DocumentSettingsValues,
    DocumentTextItem,
    DocumentTextValues,
    SettingsFormValues,
} from '../types/settings';

// Maps API enum keys ↔ form display keys
const API_TO_FORM_KEY: Record<string, string> = {
    INVOICE: 'Invoice',
    QUOTATION: 'Quotation',
    SALES_ORDER: 'Sales Order',
    AGREEMENT: 'Agreement',
};

const FORM_TO_API_KEY: Record<string, string> = {
    Invoice: 'INVOICE',
    Quotation: 'QUOTATION',
    'Sales Order': 'SALES_ORDER',
    Agreement: 'AGREEMENT',
};

/** API array → form Record */
export const prefixArrayToRecord = (items: DocumentPrefixItem[]): Record<string, string> => {
    const base = { ...DEFAULT_DOCUMENT_PREFIXES };
    items.forEach(({ type, prefix }) => {
        const formKey = API_TO_FORM_KEY[type] ?? type;
        base[formKey] = prefix;
    });
    return base;
};

/** Form Record → API array */
export const prefixRecordToArray = (record: Record<string, string>): DocumentPrefixItem[] =>
    Object.entries(record).map(([formKey, prefix]) => ({
        type: FORM_TO_API_KEY[formKey] ?? formKey.toUpperCase().replace(' ', '_'),
        prefix,
    }));

/**
 * API array → form Record, starting from the defaults: a type (or a field) the company has
 * never saved keeps its default text. Types this module doesn't show (e.g. Credit Note) are
 * kept as they are, so saving here sends them back unchanged.
 */
export const textsArrayToRecord = (
    items: DocumentTextItem[] | null | undefined,
    defaults: Record<string, DocumentTextValues>
): Record<string, DocumentTextValues> => {
    const base: Record<string, DocumentTextValues> = Object.fromEntries(
        Object.entries(defaults).map(([key, text]) => [key, { ...text }])
    );
    (Array.isArray(items) ? items : []).forEach(({ type, termsAndConditions, notes }) => {
        const formKey = API_TO_FORM_KEY[type] ?? type;
        const current = base[formKey] ?? { termsAndConditions: '', notes: '' };
        base[formKey] = {
            termsAndConditions: termsAndConditions ?? current.termsAndConditions,
            notes: notes ?? current.notes,
        };
    });
    return base;
};

/** Form Record → API array */
export const textsRecordToArray = (
    record: Record<string, DocumentTextValues>
): DocumentTextItem[] =>
    Object.entries(record).map(([formKey, { termsAndConditions, notes }]) => ({
        type: FORM_TO_API_KEY[formKey] ?? formKey.toUpperCase().replace(' ', '_'),
        termsAndConditions: termsAndConditions ?? '',
        notes: notes ?? '',
    }));

export const splitSettingsValues = (
    values: SettingsFormValues
): { businessDetails: BusinessDetailsValues; documentSettings: DocumentSettingsValues } => {
    const {
        businessName,
        address,
        city,
        state,
        pincode,
        phone,
        email,
        gstNo,
        logoUrl,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        selectedDocumentType: _,
        ...documentSettings
    } = values;
    return {
        businessDetails: {
            businessName,
            address,
            city,
            state,
            pincode,
            phone,
            email,
            gstNo,
            logoUrl,
        },
        documentSettings,
    };
};
