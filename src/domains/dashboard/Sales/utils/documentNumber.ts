// Rule 46(b): a document number (prefix + serial) is at most 16 characters of letters, digits,
// '-' and '/'. Mirrored by the backend's utils/documentNumber.js.
export const DOCUMENT_NUMBER_CHARS = /^[A-Za-z0-9/-]*$/;
export const MAX_DOCUMENT_NUMBER_LENGTH = 16;
// Leaves room for at least a 4-digit serial within the 16-character limit.
export const MAX_DOCUMENT_PREFIX_LENGTH = 12;

export const DOCUMENT_NUMBER_CHARS_MESSAGE = 'Only letters, numbers, - and / are allowed';

// Error message for a Settings prefix; null when it's valid (empty is allowed there).
export const getPrefixError = (prefix?: string | null): string | null => {
    const value = prefix ?? '';
    if (!DOCUMENT_NUMBER_CHARS.test(value)) return DOCUMENT_NUMBER_CHARS_MESSAGE;
    if (value.length > MAX_DOCUMENT_PREFIX_LENGTH) {
        return `Prefix can be at most ${MAX_DOCUMENT_PREFIX_LENGTH} characters`;
    }
    return null;
};
