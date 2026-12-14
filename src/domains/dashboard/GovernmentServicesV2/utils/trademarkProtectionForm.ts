// Trademark Protection — Subscription (Service ID 560). Unlike every other GovernmentServicesV2
// service, this one doesn't register anything new: the customer picks a business that already has
// an ACCEPTED trademark application and subscribes brand-monitoring onto it for 1 or 3 years. See
// Trademark_Protection_Subscription_Updated.pdf.
export const TRADEMARK_PROTECTION_SERVICE_ID = 560;

export const isTrademarkProtectionService = (serviceId?: number | null): boolean =>
    serviceId === TRADEMARK_PROTECTION_SERVICE_ID;

// Doc §1 — Nice Classification class (1-45), one per subscription — same options as Trademark
// Registration's own Class field (see utils/trademarkForm.ts), reused rather than duplicated.
export { TRADEMARK_CLASS_OPTIONS } from './trademarkForm';

// Doc §5 — plan length (1 or 3 year) drives the Infringement Notice entitlement count and the
// subscription_start_date/end_date sent to the vendor. Derived from the selected price variant's
// own name (e.g. "1 Year"/"3 Year") since there's no separate plan-length field in the catalog —
// defaults to 1 year when the variant name doesn't say otherwise.
export const derivePlanYears = (variantName?: string | null): 1 | 3 =>
    (variantName ?? '').includes('3') ? 3 : 1;

// IndiaFilings_PEKO_API_Integration_Guide_v1.1.pdf §19 — subscription_start_date must be the FIRST
// day of the selected month, subscription_end_date the LAST day of the month `planYears` later.
export interface SubscriptionDateRange {
    subscriptionStartDate: string;
    subscriptionEndDate: string;
}

export const computeSubscriptionDateRange = (planYears: 1 | 3, from: Date = new Date()): SubscriptionDateRange => {
    const start = new Date(from.getFullYear(), from.getMonth(), 1);
    const end = new Date(start.getFullYear(), start.getMonth() + planYears * 12, 0);
    const toIsoDate = (date: Date) =>
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return { subscriptionStartDate: toIsoDate(start), subscriptionEndDate: toIsoDate(end) };
};

// Doc §1 — collected from the customer before activation, alongside the picked business's own BID.
// subscriptionStartMonth mirrors the vendor's own CustomerCentral UI (Start Month & Year picker,
// with Expiry Month & Year auto-derived from the plan length) — stored as the FIRST day of the
// picked month ('YYYY-MM-DD') so computeSubscriptionDateRange can use it directly as `from`.
export interface TrademarkProtectionSubscriptionFields {
    applicationNumber: string;
    trademarkClass: string;
    brand: string;
    subscriptionStartMonth: string;
}

export const EMPTY_TRADEMARK_PROTECTION_FIELDS: TrademarkProtectionSubscriptionFields = {
    applicationNumber: '',
    trademarkClass: '',
    brand: '',
    subscriptionStartMonth: '',
};
