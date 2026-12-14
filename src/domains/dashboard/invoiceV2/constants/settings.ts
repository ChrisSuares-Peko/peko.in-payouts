// One GST rate list for the whole module — see constants/createInvoice.ts.
export { GST_OPTIONS } from './createInvoice';

export const INR_OPTION = [{ value: 'INR', label: 'INR — Indian Rupee' }];

export const PAYMENT_MODE_OPTIONS = [
    { value: 'CASH', label: 'Cash' },
    { value: 'BANK', label: 'Bank Transfer' },
    { value: 'CHEQUE', label: 'Cheque' },
    { value: 'UPI', label: 'UPI' },
    { value: 'PAYMENT_LINK', label: 'Payment Link' },
    { value: 'OTHERS', label: 'Others' },
];

export const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml'];
export const IMAGE_ACCEPT = '.png,.jpg,.jpeg,.svg';
export const IMAGE_TYPES_LABEL = 'PNG, JPG or SVG';

export const DOCUMENT_TYPE_OPTIONS = [
    { label: 'Invoice', value: 'Invoice' },
    { label: 'Quotation', value: 'Quotation' },
    { label: 'Sales Order', value: 'Sales Order' },
    { label: 'Agreement', value: 'Agreement' },
    { label: 'Credit Note', value: 'Credit Note' },
];

// "Payment due within N days" in the terms must match the due-days setting.
const PAYMENT_DUE_SENTENCE = /Payment due within \d+ days?/i;
const paymentDueText = (dueDays: number) =>
    `Payment due within ${dueDays} ${dueDays === 1 ? 'day' : 'days'}`;

// Rewrites the "Payment due within N days" sentence (if the terms contain it) to the given
// due days; any other wording the user wrote is left exactly as it is.
export const syncTermsDueDays = (terms: string, dueDays: number) =>
    terms && Number.isFinite(dueDays) && dueDays > 0
        ? terms.replace(PAYMENT_DUE_SENTENCE, paymentDueText(dueDays))
        : terms;

const escapeHtml = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const toNumberedList = (lines: string[]) =>
    `<ol>${lines.map(line => `<li><p>${line}</p></li>`).join('')}</ol>`;
const toParagraph = (text: string) => `<p>${text}</p>`;

// Default Invoice terms. The payment line follows the due-days setting; with no city yet the
// jurisdiction part is left out rather than saving a "[City]" placeholder.
export const buildDefaultTerms = (city: string, dueDays = 14) => {
    const place = escapeHtml(city.trim());
    return toNumberedList([
        `${paymentDueText(dueDays)} of the invoice date.`,
        'Overdue amounts attract interest at 18% per annum.',
        'Report any discrepancy within 7 days of receipt.',
        place ? `Subject to ${place} jurisdiction. E. &amp; O.E.` : 'E. &amp; O.E.',
    ]);
};

// Terms & Conditions and Notes of one document type.
export type DocumentText = { termsAndConditions: string; notes: string };

// Filled in from the linked invoice when a credit note is created.
export const CREDIT_NOTE_INVOICE_NUMBER = '[number]';
export const CREDIT_NOTE_INVOICE_DATE = '[date]';

// Default Terms & Conditions and Notes per document type (keys match DOCUMENT_TYPE_OPTIONS).
// Used for any type, or field, the company hasn't saved its own text for.
export const buildDefaultDocumentTexts = (
    city: string,
    dueDays = 14
): Record<string, DocumentText> => {
    const place = escapeHtml(city.trim());
    return {
        Invoice: {
            termsAndConditions: buildDefaultTerms(city, dueDays),
            notes: toParagraph(
                'Thank you for your business. Please quote the invoice number when you pay.'
            ),
        },
        Quotation: {
            termsAndConditions: toNumberedList([
                'Valid for 30 days from the date of issue.',
                'Prices exclude GST, which is charged as applicable.',
                'Delivery within 14 days of order confirmation.',
                'Subject to stock availability.',
            ]),
            notes: toParagraph(
                'Please send your purchase order with this quotation number to confirm.'
            ),
        },
        'Sales Order': {
            termsAndConditions: toNumberedList([
                'GST is charged as applicable at the time of invoicing.',
                'Payment as per the agreed terms.',
                'Cancellation only with our written consent.',
                ...(place ? [`Subject to ${place} jurisdiction.`] : []),
            ]),
            notes: toParagraph('Thank you for your order. We will share dispatch details soon.'),
        },
        Agreement: {
            termsAndConditions: toNumberedList([
                'Fees exclude GST, which is charged as applicable.',
                'Either party may terminate with 30 days’ written notice.',
                'Both parties will keep each other’s information confidential.',
                place
                    ? `Governed by Indian law, subject to ${place} jurisdiction.`
                    : 'Governed by Indian law.',
            ]),
            notes: toParagraph('Please sign and return a copy to confirm acceptance.'),
        },
        'Credit Note': {
            termsAndConditions: toNumberedList([
                `Issued against Invoice No. ${CREDIT_NOTE_INVOICE_NUMBER} dated ${CREDIT_NOTE_INVOICE_DATE}.`,
                'Please reverse the matching input tax credit in your GST return.',
                'Will be adjusted against your outstanding balance or future invoices.',
            ]),
            notes: toParagraph('Please quote this credit note number in any related query.'),
        },
    };
};

// Puts the linked invoice's number and date into a credit note's text.
export const fillCreditNoteText = (text: string, invoiceNumber: string, invoiceDate: string) =>
    text
        .split(CREDIT_NOTE_INVOICE_NUMBER)
        .join(escapeHtml(invoiceNumber))
        .split(CREDIT_NOTE_INVOICE_DATE)
        .join(escapeHtml(invoiceDate));

export const DEFAULT_DOCUMENT_PREFIXES: Record<string, string> = {
    Invoice: 'INV',
    Quotation: 'QO',
    'Sales Order': 'SO',
    Agreement: 'AGR',
    'Credit Note': 'CN',
};
