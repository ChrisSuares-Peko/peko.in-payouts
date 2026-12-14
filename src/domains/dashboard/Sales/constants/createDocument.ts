import { DocumentType } from '../types/documents';

export const DOC_CONFIG: Record<
    DocumentType,
    {
        title: string;
        sectionTitle: string;
        numberLabel: string;
        numberPlaceholder: string;
        submitLabel: string;
        updateLabel: string;
        dateLabel: string;
        dueDateLabel: string;
    }
> = {
    INVOICE: {
        title: 'Invoice',
        sectionTitle: 'Invoice Details',
        numberLabel: 'Invoice Number',
        numberPlaceholder: 'Enter Invoice Number',
        submitLabel: 'Generate Invoice',
        updateLabel: 'Update Invoice',
        dateLabel: 'Invoice Date',
        dueDateLabel: 'Due Date',
    },
    SALES_ORDER: {
        title: 'Sales Order',
        sectionTitle: 'Order Details',
        numberLabel: 'Order Number',
        numberPlaceholder: 'Enter Order Number',
        submitLabel: 'Create Sales Order',
        updateLabel: 'Update Sales Order',
        dateLabel: 'Order Date',
        dueDateLabel: 'Due Date',
    },
    QUOTATION: {
        title: 'Quotation',
        sectionTitle: 'Quotation Details',
        numberLabel: 'Quotation Number',
        numberPlaceholder: 'Enter Quotation Number',
        submitLabel: 'Create Quotation',
        updateLabel: 'Update Quotation',
        dateLabel: 'Issue Date',
        dueDateLabel: 'Valid Until',
    },
};

export const COUNTRY_OPTIONS = [
    { value: 'Australia', label: 'Australia' },
    { value: 'Bangladesh', label: 'Bangladesh' },
    { value: 'Brazil', label: 'Brazil' },
    { value: 'Canada', label: 'Canada' },
    { value: 'China', label: 'China' },
    { value: 'Denmark', label: 'Denmark' },
    { value: 'France', label: 'France' },
    { value: 'Germany', label: 'Germany' },
    { value: 'Hong Kong', label: 'Hong Kong' },
    { value: 'Indonesia', label: 'Indonesia' },
    { value: 'Italy', label: 'Italy' },
    { value: 'Japan', label: 'Japan' },
    { value: 'Malaysia', label: 'Malaysia' },
    { value: 'Mexico', label: 'Mexico' },
    { value: 'Nepal', label: 'Nepal' },
    { value: 'Netherlands', label: 'Netherlands' },
    { value: 'New Zealand', label: 'New Zealand' },
    { value: 'Norway', label: 'Norway' },
    { value: 'Saudi Arabia', label: 'Saudi Arabia' },
    { value: 'Singapore', label: 'Singapore' },
    { value: 'South Africa', label: 'South Africa' },
    { value: 'South Korea', label: 'South Korea' },
    { value: 'Spain', label: 'Spain' },
    { value: 'Sri Lanka', label: 'Sri Lanka' },
    { value: 'Sweden', label: 'Sweden' },
    { value: 'Switzerland', label: 'Switzerland' },
    { value: 'Thailand', label: 'Thailand' },
    { value: 'United Arab Emirates', label: 'United Arab Emirates' },
    { value: 'United Kingdom', label: 'United Kingdom' },
    { value: 'United States', label: 'United States' },
];

export const CURRENCY_OPTIONS = [
    { value: 'INR', label: 'INR — Indian Rupee' },
    { value: 'USD', label: 'USD - US Dollar' },
    { value: 'EUR', label: 'EUR - Euro' },
    { value: 'GBP', label: 'GBP - British Pound' },
    { value: 'AED', label: 'AED - UAE Dirham' },
    { value: 'SAR', label: 'SAR - Saudi Riyal' },
    { value: 'SGD', label: 'SGD - Singapore Dollar' },
    { value: 'AUD', label: 'AUD - Australian Dollar' },
    { value: 'CAD', label: 'CAD - Canadian Dollar' },
    { value: 'JPY', label: 'JPY - Japanese Yen' },
    { value: 'CNY', label: 'CNY - Chinese Yuan' },
    { value: 'CHF', label: 'CHF - Swiss Franc' },
    { value: 'HKD', label: 'HKD - Hong Kong Dollar' },
    { value: 'MYR', label: 'MYR - Malaysian Ringgit' },
    { value: 'THB', label: 'THB - Thai Baht' },
    { value: 'KRW', label: 'KRW - South Korean Won' },
    { value: 'BDT', label: 'BDT - Bangladeshi Taka' },
    { value: 'LKR', label: 'LKR - Sri Lankan Rupee' },
    { value: 'NPR', label: 'NPR - Nepalese Rupee' },
    { value: 'ZAR', label: 'ZAR - South African Rand' },
    { value: 'BRL', label: 'BRL - Brazilian Real' },
];

export const UNIT_OPTIONS = [
    { value: 'pcs', label: 'Pcs' },
    { value: 'kg', label: 'Kg' },
    { value: 'ltr', label: 'Ltr' },
    { value: 'nos', label: 'Nos' },
    { value: 'mtr', label: 'Mtr' },
    { value: 'box', label: 'Box' },
    { value: 'set', label: 'Set' },
    { value: 'hr', label: 'Hr' },
    { value: 'non', label: 'Non' },
];

export const DECIMAL_QUANTITY_UNITS = ['kg', 'ltr', 'mtr', 'hr'];

// Max decimal places a line-item quantity may have, per unit. Measured units (weight, volume,
// length, time) go to 3; every other unit — custom ones included — uses the default.
export const QUANTITY_DECIMALS: Record<string, number> = { kg: 3, ltr: 3, mtr: 3, hr: 3 };
export const DEFAULT_QUANTITY_DECIMALS = 2;
// Remaining-quantity maths (credit notes) rounds to the largest precision any unit allows.
export const MAX_QUANTITY_DECIMALS = 3;

export const GST_MODE_OPTIONS = [
    { value: 'Exclusive', label: 'Exclusive (GST added on top)' },
    { value: 'Inclusive', label: 'Inclusive (GST included in price)' },
];

// GST 2.0 (effective 22 Sep 2025) adds 0.25%, 3% and 40%. 12% and 28% stay for older
// invoices/credit notes and goods still taxed at 28%. Shared by items, Settings and Catalog.
export const GST_OPTIONS = [
    { value: '0', label: 'GST 0%' },
    { value: '0.25', label: 'GST 0.25%' },
    { value: '3', label: 'GST 3%' },
    { value: '5', label: 'GST 5%' },
    { value: '12', label: 'GST 12%' },
    { value: '18', label: 'GST 18%' },
    { value: '28', label: 'GST 28%' },
    { value: '40', label: 'GST 40%' },
];

// International invoices carry no GST — line items are either a zero-rated export or exempt.
export const GST_OPTIONS_INTERNATIONAL = [
    { value: 'EXPORT_0', label: '0% Export' },
    { value: 'EXEMPTED', label: 'Exempted' },
];

// Freight row: GST is picked from these rates only (the server accepts the same four).
export const FREIGHT_GST_OPTIONS = [
    { value: '0', label: '0%' },
    { value: '5', label: '5%' },
    { value: '18', label: '18%' },
    { value: '40', label: '40%' },
];

export const DEFAULT_FREIGHT = {
    description: 'Freight and delivery',
    sac: '9965',
    amount: '',
    taxRate: '18',
    reverseCharge: false,
};

// Notified reverse-charge supplies (Sec 9(3)/9(4)) — same keys as the backend.
export const REVERSE_CHARGE_CATEGORY_OPTIONS = [
    { value: 'GTA', label: 'Goods transport agency (GTA) services' },
    { value: 'LEGAL', label: 'Legal services by an advocate or firm of advocates' },
    { value: 'SPONSORSHIP', label: 'Sponsorship services' },
    { value: 'SECURITY', label: 'Security services' },
    { value: 'MOTOR_VEHICLE', label: 'Renting of motor vehicle' },
    { value: 'DIRECTOR', label: 'Services by a director' },
    { value: 'OTHER', label: 'Other notified supply (Section 9(3) / 9(4))' },
];
