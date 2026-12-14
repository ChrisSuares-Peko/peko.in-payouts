// IndiaFilings collects payment for these on their own checkout page instead of our payment flow.

export const usesVendorCheckout = (serviceName?: string | null): boolean => {
    const name = (serviceName ?? '').toLowerCase();
    return (
        name.includes('digital signature') ||
        /\bdsc\b/.test(name) ||
        name.includes('virtual office') ||
        (name.includes('fssai') && (name.includes('licen') || name.includes('central')))
    );
};

// IndiaFilings' return URL is static, so the return page learns which application was being paid
// for from what we leave in this browser just before redirecting.
const PENDING_CHECKOUT_KEY = 'govtServicesVendorCheckout';

export interface PendingVendorCheckout {
    applicationRowId: number;
    serviceName: string;
    servicePath: string;
    formPath: string;
}

export const savePendingCheckout = (pending: PendingVendorCheckout) => {
    try {
        localStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(pending));
    } catch {
        // Storage blocked: the return page falls back to My Applications.
    }
};

export const readPendingCheckout = (): PendingVendorCheckout | null => {
    try {
        const raw = localStorage.getItem(PENDING_CHECKOUT_KEY);
        const pending = raw ? (JSON.parse(raw) as PendingVendorCheckout) : null;
        return pending?.applicationRowId ? pending : null;
    } catch {
        return null;
    }
};

export const clearPendingCheckout = () => {
    try {
        localStorage.removeItem(PENDING_CHECKOUT_KEY);
    } catch {
        // Nothing to clear.
    }
};
