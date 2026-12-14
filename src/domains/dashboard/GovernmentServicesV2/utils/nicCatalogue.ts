// NIC cascade for UDYAM Form 3, read from the vendor's dropdowns API (service 17, nic_activity):
// activity -> 2-digit -> 4-digit -> list of 5-digit, every key a "<code>-<label>" string that the
// Smart Form takes verbatim.
export type NicTree = Record<string, Record<string, Record<string, string[]>>>;

// Manufacturing / Services / Trading — the Smart Form's separate major_activity field, not part of the tree.
export const MAJOR_ACTIVITY_OPTIONS = [
    { label: 'Manufacturing', value: 'Manufacturing' },
    { label: 'Services', value: 'Services' },
    { label: 'Trading', value: 'Trading' },
];

const byCode = (a: string, b: string) => parseInt(a, 10) - parseInt(b, 10);

const toOptions = (values: string[]) => [...values].sort(byCode).map((value) => ({ label: value, value }));

export const getNicActivityOptions = (tree: NicTree | null) => toOptions(Object.keys(tree ?? {}));

export const getNicTwoDigitOptions = (tree: NicTree | null, activity: string) =>
    toOptions(Object.keys(tree?.[activity] ?? {}));

export const getNicFourDigitOptions = (tree: NicTree | null, activity: string, twoDigit: string) =>
    toOptions(Object.keys(tree?.[activity]?.[twoDigit] ?? {}));

export const getNicFiveDigitOptions = (tree: NicTree | null, activity: string, twoDigit: string, fourDigit: string) =>
    toOptions(tree?.[activity]?.[twoDigit]?.[fourDigit] ?? []);
