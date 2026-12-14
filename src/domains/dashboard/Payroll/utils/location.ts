// Employee Location (the branch or office an employee works from): naming rules shared by
// Add Employee, the profile edit and the bulk upload View and Edit form. Keep in step with
// the backend copy in Peko-IN payroll/src/utils/location.js.
import * as Yup from 'yup';

export const REMOTE_LOCATION = 'Remote';
export const LOCATION_MAX_LENGTH = 50;
export const LOCATION_CHARACTERS_MESSAGE =
    'Location can have letters, numbers, spaces and , . & ( ) / - only';
export const LOCATION_LENGTH_MESSAGE = 'Location can be up to 50 characters';

// Starts with a letter or number; then letters, numbers, spaces and , . & ( ) / -
const LOCATION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 ,.&()/-]*$/;

// Leading, trailing and repeated spaces are removed.
export const normalizeLocationName = (raw: unknown): string =>
    raw === null || raw === undefined ? '' : String(raw).replace(/\s+/g, ' ').trim();

// Locations are the same whatever the letter case.
export const locationKey = (raw: unknown): string => normalizeLocationName(raw).toLowerCase();

// The message for a name that breaks the rules, or null. Blank is allowed (Location is optional).
export const locationNameError = (raw: unknown): string | null => {
    const name = normalizeLocationName(raw);
    if (!name) return null;
    if (!LOCATION_PATTERN.test(name)) return LOCATION_CHARACTERS_MESSAGE;
    if (name.length > LOCATION_MAX_LENGTH) return LOCATION_LENGTH_MESSAGE;
    return null;
};

// Form rule for an optional Location field.
export const locationValidation = Yup.string()
    .nullable()
    .test('location-name', (value, context) => {
        const message = locationNameError(value);
        return message ? context.createError({ message }) : true;
    });

// The dropdown's list: "Remote" first, always; then the rest A to Z, each name once whatever
// its letter case (the first spelling given wins).
export const sortLocations = (names: string[]): string[] => {
    const byKey = new Map<string, string>();
    names.forEach(raw => {
        const name = normalizeLocationName(raw);
        const key = name.toLowerCase();
        if (name && key !== REMOTE_LOCATION.toLowerCase() && !byKey.has(key)) byKey.set(key, name);
    });
    const rest = [...byKey.values()].sort((a, b) =>
        a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true })
    );
    return [REMOTE_LOCATION, ...rest];
};

// The listed location with the same name, whatever the letter case and spacing.
export const findLocation = (names: string[], raw: unknown): string | undefined => {
    const key = locationKey(raw);
    return key ? names.find(name => locationKey(name) === key) : undefined;
};

// The listed locations containing the typed text (any letter case), in list order.
export const filterLocations = (names: string[], typed: unknown): string[] => {
    const key = locationKey(typed);
    return key ? names.filter(name => locationKey(name).includes(key)) : names;
};
