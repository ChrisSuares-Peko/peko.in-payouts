// Official GST state codes — the first 2 digits of a GSTIN — keyed by the state names used
// in the Indian states dropdown. Kept in sync with the backend's utils/gstStateCodes.js.
const GST_STATE_CODES: Record<string, string> = {
    'Jammu and Kashmir': '01',
    'Himachal Pradesh': '02',
    Punjab: '03',
    Chandigarh: '04',
    Uttarakhand: '05',
    Haryana: '06',
    Delhi: '07',
    Rajasthan: '08',
    'Uttar Pradesh': '09',
    Bihar: '10',
    Sikkim: '11',
    'Arunachal Pradesh': '12',
    Nagaland: '13',
    Manipur: '14',
    Mizoram: '15',
    Tripura: '16',
    Meghalaya: '17',
    Assam: '18',
    'West Bengal': '19',
    Jharkhand: '20',
    Odisha: '21',
    Chhattisgarh: '22',
    'Madhya Pradesh': '23',
    Gujarat: '24',
    'Daman and Diu': '25',
    'Dadra and Nagar Haveli and Daman and Diu': '26',
    'Dadra and Nagar Haveli': '26',
    Maharashtra: '27',
    Karnataka: '29',
    Goa: '30',
    Lakshadweep: '31',
    Kerala: '32',
    'Tamil Nadu': '33',
    Puducherry: '34',
    'Andaman and Nicobar Islands': '35',
    Telangana: '36',
    'Andhra Pradesh': '37',
    Ladakh: '38',
};

// Older codes a GSTIN can still legally carry for a state whose code has since changed.
const LEGACY_CODES: Record<string, string[]> = {
    '37': ['28'], // Andhra Pradesh — registrations from before the 2014 split
    '26': ['25'], // Dadra and Nagar Haveli and Daman and Diu — Daman and Diu before the 2020 merger
};
const OTHER_TERRITORY = '97';

// "Jammu and Kashmir" and "Jammu & Kashmir" compare equal.
const normaliseState = (name: string) =>
    name.toLowerCase().replace(/&/g, ' and ').replace(/\s+/g, ' ').trim();

const CODE_BY_STATE = Object.entries(GST_STATE_CODES).reduce<Record<string, string>>(
    (acc, [name, code]) => ({ ...acc, [normaliseState(name)]: code }),
    {}
);

const STATE_BY_CODE: Record<string, string> = {
    ...Object.fromEntries(Object.entries(GST_STATE_CODES).map(([name, code]) => [code, name])),
    '26': 'Dadra and Nagar Haveli and Daman and Diu',
    '28': 'Andhra Pradesh (Before Division)',
    '97': 'Other Territory',
};

// 'Karnataka' → '29'; null when the name isn't a known state.
export const gstStateCodeFromName = (name?: string | null): string | null =>
    name ? (CODE_BY_STATE[normaliseState(name)] ?? null) : null;

// Error message when the GSTIN's state code (first 2 digits) doesn't belong to `state`;
// null when they match or there's nothing to compare (no GSTIN, unknown state).
export const getGstinStateMismatch = (
    gstin?: string | null,
    state?: string | null
): string | null => {
    const gstinCode = gstin ? gstin.trim().slice(0, 2) : '';
    const stateCode = gstStateCodeFromName(state);
    if (!gstinCode || !stateCode || gstinCode === OTHER_TERRITORY) return null;
    if (gstinCode === stateCode || LEGACY_CODES[stateCode]?.includes(gstinCode)) return null;
    const gstinState = STATE_BY_CODE[gstinCode];
    return `GSTIN state code ${gstinCode}${gstinState ? ` (${gstinState})` : ''} does not match the selected state.`;
};

// Seller's state for the tax head: the state its own GSTIN is registered in (current name, so a
// pre-split code like 28 still matches Andhra Pradesh); its profile state when it has no GSTIN.
// Mirrors the backend's deriveTaxType, which decides the head actually saved.
export const supplierGstState = (gstin?: string | null, profileState?: string | null): string => {
    const code = gstin ? gstin.trim().slice(0, 2) : '';
    const currentCode =
        Object.keys(LEGACY_CODES).find(current => LEGACY_CODES[current].includes(code)) ?? code;
    return STATE_BY_CODE[currentCode] ?? profileState ?? '';
};

// Rule 46(n): IGST when the Place of Supply (the buyer's state if left blank) is a different
// state from the seller's; CGST + SGST otherwise.
export const isInterStateSupply = (
    businessState?: string | null,
    placeOfSupply?: string | null,
    buyerState?: string | null
): boolean => {
    const supplyState = placeOfSupply || buyerState;
    if (!businessState || !supplyState) return false;
    const supplyCode = gstStateCodeFromName(supplyState);
    const businessCode = gstStateCodeFromName(businessState);
    if (supplyCode && businessCode) return supplyCode !== businessCode;
    return supplyState.toLowerCase() !== businessState.toLowerCase();
};
