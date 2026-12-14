import { Packages } from '@src/domains/admin/settings/types/package';

export type GatewayChargeTerms = {
    percentage: number | string | null;
    fixed: number | string | null;
};

// What the partner's invoices and receipts show instead of Peko's; a blank field falls back to Peko's.
export type PartnerInvoiceDetails = {
    legalName?: string;
    email?: string;
    phone?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    pincode?: string;
    siteUrl?: string;
    gstin?: string;
    logo?: string;
};

// On the way out the logo is a new file's base64, null to remove it, or left out to keep it.
export type PartnerInvoiceDetailsPayload = Omit<PartnerInvoiceDetails, 'logo'> & {
    logo?: string | null;
    logoFormat?: string;
};

export type WhitelabelPartnerRow = {
    id: number;
    registeredBy: string | number;
    sharePercentage: string | number | null;
    gatewayCharge?: GatewayChargeTerms | null;
    brandingStatus: boolean | number;
    state?: string | null;
    assets?: { baseUrl?: string; invoice?: PartnerInvoiceDetails } | null;
    credential?: { id: number; name: string } | null;
    createdAt: string;
};

export type SubscriptionPackage = Packages & {
    serviceName?: string | null;
    // Accounting has confirmed the package's price and discount.
    configured: boolean;
};

export type SubscriptionPackagesResponse = {
    recordsTotal: number;
    recordsFiltered: number;
    data: SubscriptionPackage[];
};

export type SubscriptionPricing = {
    packagePrices: { monthly: number; annually: number };
    discount: { monthly: number; annually: number };
};
