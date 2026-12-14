import { PartnerInvoiceDetails, PartnerInvoiceDetailsPayload } from '../types/catalog';

const TEXT_FIELDS = [
    'legalName',
    'email',
    'phone',
    'addressLine1',
    'addressLine2',
    'city',
    'pincode',
    'siteUrl',
    'gstin',
] as const;

export type PartnerInvoiceInputs = Record<(typeof TEXT_FIELDS)[number], string> & {
    logo: string | null;
    logoFormat?: string;
};

export const partnerInvoiceInputs = (
    invoice: PartnerInvoiceDetails | null | undefined
): PartnerInvoiceInputs => ({
    legalName: invoice?.legalName ?? '',
    email: invoice?.email ?? '',
    phone: invoice?.phone ?? '',
    addressLine1: invoice?.addressLine1 ?? '',
    addressLine2: invoice?.addressLine2 ?? '',
    city: invoice?.city ?? '',
    pincode: invoice?.pincode ?? '',
    siteUrl: invoice?.siteUrl ?? '',
    gstin: invoice?.gstin ?? '',
    logo: invoice?.logo ?? null,
});

// Nothing goes out when the section is untouched. A logo that was not changed is left out so
// the saved one stays; one that was removed goes out as null.
export const partnerInvoiceDetailsOf = (
    values: PartnerInvoiceInputs,
    initial: PartnerInvoiceInputs
): PartnerInvoiceDetailsPayload | undefined => {
    const text = (key: (typeof TEXT_FIELDS)[number]) =>
        key === 'gstin' ? values[key].trim().toUpperCase() : values[key].trim();
    const textChanged = TEXT_FIELDS.some(key => text(key) !== initial[key]);
    const logoChanged = values.logo !== initial.logo;
    if (!textChanged && !logoChanged) return undefined;

    return {
        legalName: text('legalName'),
        email: text('email'),
        phone: text('phone'),
        addressLine1: text('addressLine1'),
        addressLine2: text('addressLine2'),
        city: text('city'),
        pincode: text('pincode'),
        siteUrl: text('siteUrl'),
        gstin: text('gstin'),
        ...(logoChanged && {
            logo: values.logo,
            ...(values.logo !== null && { logoFormat: values.logoFormat }),
        }),
    };
};
