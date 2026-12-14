const HIDE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

type SessionIds = { id?: number | string | null; subCorporateId?: number | string | null };

export const sessionKeyOf = ({ id, subCorporateId }: SessionIds) =>
    subCorporateId ? `${id}-${subCorporateId}` : String(id ?? '');

export const promoHideKey = (sessionKey: string) => `postpaid:promoHiddenUntil:${sessionKey}`;

export const isPromoHidden = (sessionKey: string, now: number = Date.now()) => {
    try {
        const value = window.localStorage.getItem(promoHideKey(sessionKey));
        const until = value ? Date.parse(value) : Number.NaN;
        return Number.isFinite(until) && until > now;
    } catch {
        return false;
    }
};

export const hidePromo = (sessionKey: string, now: number = Date.now()) => {
    try {
        window.localStorage.setItem(
            promoHideKey(sessionKey),
            new Date(now + HIDE_DAYS * DAY_MS).toISOString()
        );
        return true;
    } catch {
        return false;
    }
};
