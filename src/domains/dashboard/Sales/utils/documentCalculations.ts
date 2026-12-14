import { FreightValues, ItemValues } from '../types/createDocument';

// One rounding rule end to end (mirrored by the backend's utils/invoiceTotals.js): every
// per-line figure is fixed to 2 decimals once, and every summary total is an exact sum of
// those 2-decimal figures.
const r2 = (n: number): number => Math.round(n * 100) / 100;
const toPaise = (n: number): number => Math.round(n * 100);

export type LineAmounts = {
    base: number;
    discount: number;
    taxable: number;
    tax: number;
    cgst: number;
    sgst: number;
    total: number;
};

// Tax on shipping (Sec 15). Off: shipping is added to the total after tax, untaxed. On: it's
// split equally across the lines and each share is taxed at its line's rate. A credit note
// passes the linked invoice's items as `basisItems`, so credited shipping is reversed across
// the original lines at their rates.
export type ShippingTaxOptions = {
    taxable?: boolean;
    basisItems?: Pick<ItemValues, 'taxRate' | 'taxMode'>[];
    // Freight line (one unit, GST on top): in the taxable value and total, not the subtotal.
    freight?: Pick<FreightValues, 'amount' | 'taxRate' | 'reverseCharge'> | null;
    // Reverse charge switch: lines flagged `reverseCharge` have their GST worked out but not
    // charged (left out of CGST/SGST/IGST and the total) — the recipient pays it.
    reverseCharge?: boolean;
};

type DocumentLine = LineAmounts & { reverseCharge?: boolean; isFreight?: boolean };

// The freight as an item-shaped line, so it is taxed exactly like any other line.
export const freightAsItem = (
    freight: Pick<FreightValues, 'amount' | 'taxRate' | 'reverseCharge'>
): ItemValues => ({
    name: '',
    hsn: '',
    quantity: '1',
    unit: 'OTH',
    unitPrice: String(freight.amount || 0),
    discount: '0',
    taxRate: String(freight.taxRate || 0),
    taxMode: 'Exclusive',
    netAmount: '',
    reverseCharge: !!freight.reverseCharge,
});

export type ShippingTaxShare = { rate: number; amount: number; taxable: number; tax: number };

// `shippingShare` is added into the line before tax: on an Exclusive line it joins the
// taxable value (GST on top); on an Inclusive line it joins the GST-inclusive amount the tax
// is extracted from. Discount applies to the item only.
export const computeLineAmounts = (item: ItemValues, shippingShare = 0): LineAmounts => {
    const qty = parseFloat(item.quantity) || 0;
    const unitPrice = parseFloat(item.unitPrice) || 0;
    // Kept within 0–100 so an out-of-range entry (already flagged by the form) can't push the
    // live summary negative.
    const discountPct = Math.min(Math.max(parseFloat(item.discount) || 0, 0), 100);
    const taxRate = parseFloat(item.taxRate) || 0;
    const gross = qty * unitPrice;

    let base: number;
    let discount: number;
    let taxable: number;
    let tax: number;
    let total: number;

    if (item.taxMode === 'Inclusive') {
        // GST is embedded — the discounted inclusive price is what the customer pays, so it is
        // fixed first and the taxable value / GST are extracted from it.
        const itemTotal = r2(gross * (1 - discountPct / 100));
        base = taxRate > 0 ? r2(gross / (1 + taxRate / 100)) : r2(gross);
        const itemTaxable = taxRate > 0 ? r2(itemTotal / (1 + taxRate / 100)) : itemTotal;
        discount = r2(base - itemTaxable);
        total = r2(itemTotal + shippingShare);
        taxable = taxRate > 0 ? r2(total / (1 + taxRate / 100)) : total;
        tax = r2(total - taxable);
    } else {
        // Exclusive: GST added on top of the discounted price
        base = r2(gross);
        discount = r2(base * (discountPct / 100));
        taxable = r2(r2(base - discount) + shippingShare);
        tax = r2(taxable * (taxRate / 100));
        total = r2(taxable + tax);
    }

    // CGST + SGST must add back to the line's tax exactly, so SGST takes the odd paisa.
    const cgst = r2(tax / 2);
    const sgst = r2(tax - cgst);

    return { base, discount, taxable, tax, cgst, sgst, total };
};

// Shipping split equally across `count` lines; the last line takes the leftover paisa so the
// shares always add back to the exact shipping amount (100 over 3 → 33.33, 33.33, 33.34).
export const splitShipping = (count: number, shipping: string | number): number[] => {
    if (count <= 0) return [];
    const totalPaise = Math.max(toPaise(Number(shipping) || 0), 0);
    const each = Math.floor(totalPaise / count);
    return Array.from(
        { length: count },
        (_, i) => (i === count - 1 ? totalPaise - each * (count - 1) : each) / 100
    );
};

type DocumentLines = { lines: DocumentLine[]; shares: ShippingTaxShare[]; taxesShipping: boolean };

const computeShippingLines = (
    items: ItemValues[],
    shipping: string | number = 0,
    options: ShippingTaxOptions = {}
): DocumentLines => {
    const shippingLines = options.basisItems ?? items;
    const taxesShipping =
        !!options.taxable && toPaise(Number(shipping) || 0) > 0 && shippingLines.length > 0;
    if (!taxesShipping) {
        return { lines: items.map(item => computeLineAmounts(item)), shares: [], taxesShipping };
    }

    const splits = splitShipping(shippingLines.length, shipping);
    if (options.basisItems) {
        // Shipping-only line at each original line's rate and tax mode.
        const shippingOnly = options.basisItems.map((basis, i) =>
            computeLineAmounts(
                { ...basis, quantity: '0', unitPrice: '0', discount: '0' } as ItemValues,
                splits[i]
            )
        );
        return {
            lines: [...items.map(item => computeLineAmounts(item)), ...shippingOnly],
            shares: shippingOnly.map((line, i) => ({
                rate: parseFloat(options.basisItems![i].taxRate) || 0,
                amount: splits[i],
                taxable: line.taxable,
                tax: line.tax,
            })),
            taxesShipping,
        };
    }

    const lines = items.map((item, i) => computeLineAmounts(item, splits[i]));
    return {
        lines,
        shares: items.map((item, i) => {
            const itemOnly = computeLineAmounts(item);
            return {
                rate: parseFloat(item.taxRate) || 0,
                amount: splits[i],
                taxable: r2(lines[i].taxable - itemOnly.taxable),
                tax: r2(lines[i].tax - itemOnly.tax),
            };
        }),
        taxesShipping,
    };
};

// Item lines (+ shipping-only lines) with each item's reverse-charge flag, then the freight line.
const computeDocumentLines = (
    items: ItemValues[],
    shipping: string | number = 0,
    options: ShippingTaxOptions = {}
): DocumentLines => {
    const result = computeShippingLines(items, shipping, options);
    // The first items.length lines are always the items, in order.
    const lines: DocumentLine[] = result.lines.map((line, i) =>
        i < items.length
            ? { ...line, reverseCharge: !!options.reverseCharge && !!items[i].reverseCharge }
            : line
    );
    if (options.freight) {
        lines.push({
            ...computeLineAmounts(freightAsItem(options.freight)),
            isFreight: true,
            reverseCharge: !!options.reverseCharge && !!options.freight.reverseCharge,
        });
    }
    return { ...result, lines };
};

const sumField = (lines: LineAmounts[], field: keyof LineAmounts): number =>
    lines.reduce((acc, line) => acc + toPaise(line[field]), 0) / 100;

const sumLines = (
    items: ItemValues[],
    field: keyof LineAmounts,
    shipping?: string | number,
    options?: ShippingTaxOptions
): number => sumField(computeDocumentLines(items, shipping, options).lines, field);

// GST actually charged on the invoice — reverse-charge lines left out.
const sumCharged = (
    items: ItemValues[],
    field: keyof LineAmounts,
    shipping?: string | number,
    options?: ShippingTaxOptions
): number =>
    sumField(
        computeDocumentLines(items, shipping, options).lines.filter(line => !line.reverseCharge),
        field
    );

// GST the recipient pays under reverse charge.
const sumReverseCharge = (
    items: ItemValues[],
    field: keyof LineAmounts,
    shipping?: string | number,
    options?: ShippingTaxOptions
): number =>
    sumField(
        computeDocumentLines(items, shipping, options).lines.filter(line => line.reverseCharge),
        field
    );

// A reverse-charge line totals to its taxable value — its GST isn't charged.
export const computeNetAmount = (item: ItemValues, reverseChargeOn = false): number => {
    const line = computeLineAmounts(item);
    return reverseChargeOn && item.reverseCharge ? line.taxable : line.total;
};

export const calcSubtotal = (items: ItemValues[]): string => sumLines(items, 'base').toFixed(2);

export const calcDiscount = (items: ItemValues[]): string => sumLines(items, 'discount').toFixed(2);

export const calcTaxableValue = (
    items: ItemValues[],
    shipping?: string | number,
    options?: ShippingTaxOptions
): string => sumLines(items, 'taxable', shipping, options).toFixed(2);

export const calcTax = (
    items: ItemValues[],
    shipping?: string | number,
    options?: ShippingTaxOptions
): string => sumCharged(items, 'tax', shipping, options).toFixed(2);

export const calcCgst = (
    items: ItemValues[],
    shipping?: string | number,
    options?: ShippingTaxOptions
): string => sumCharged(items, 'cgst', shipping, options).toFixed(2);

export const calcSgst = (
    items: ItemValues[],
    shipping?: string | number,
    options?: ShippingTaxOptions
): string => sumCharged(items, 'sgst', shipping, options).toFixed(2);

// Reverse charge: the GST shown for the recipient to pay — never added to the total.
export const calcReverseChargeTax = (
    items: ItemValues[],
    shipping?: string | number,
    options?: ShippingTaxOptions
): string => sumReverseCharge(items, 'tax', shipping, options).toFixed(2);

export const calcReverseChargeCgst = (
    items: ItemValues[],
    shipping?: string | number,
    options?: ShippingTaxOptions
): string => sumReverseCharge(items, 'cgst', shipping, options).toFixed(2);

export const calcReverseChargeSgst = (
    items: ItemValues[],
    shipping?: string | number,
    options?: ShippingTaxOptions
): string => sumReverseCharge(items, 'sgst', shipping, options).toFixed(2);

export const calcTotal = (
    items: ItemValues[],
    shipping: string,
    options?: ShippingTaxOptions
): string => {
    const { lines, taxesShipping } = computeDocumentLines(items, shipping, options);
    // Taxed shipping is already inside the lines; untaxed shipping is added after tax.
    const untaxedShipping = taxesShipping ? 0 : toPaise(Number(shipping || 0));
    // Reverse-charge lines add their taxable value only — their GST is paid by the recipient.
    const chargedTax = sumField(
        lines.filter(line => !line.reverseCharge),
        'tax'
    );
    return (
        (toPaise(sumField(lines, 'taxable')) + toPaise(chargedTax) + untaxedShipping) /
        100
    ).toFixed(2);
};

// Shipping shares grouped by rate, lowest rate first; [] when shipping isn't taxed.
export const calcShippingBreakup = (
    items: ItemValues[],
    shipping: string | number,
    options?: ShippingTaxOptions
): ShippingTaxShare[] => {
    const byRate = new Map<number, ShippingTaxShare>();
    computeShippingLines(items, shipping, options).shares.forEach(share => {
        const row = byRate.get(share.rate) ?? { rate: share.rate, amount: 0, taxable: 0, tax: 0 };
        row.amount = r2(row.amount + share.amount);
        row.taxable = r2(row.taxable + share.taxable);
        row.tax = r2(row.tax + share.tax);
        byRate.set(share.rate, row);
    });
    return [...byRate.values()].sort((a, b) => a.rate - b.rate);
};

// "Shipping ₹200.00 taxed at item rates: ₹50.00 @ 5%, ₹100.00 @ 18%"; '' when not taxed.
export const formatShippingTaxNote = (
    breakup: ShippingTaxShare[],
    shipping: string | number,
    currencySymbol = '₹'
): string => {
    if (breakup.length === 0) return '';
    const money = (value: number) =>
        `${currencySymbol}${value.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    const shares = breakup.map(row => `${money(row.amount)} @ ${row.rate}%`).join(', ');
    return `Shipping ${money(Number(shipping) || 0)} taxed at item rates: ${shares}`;
};

export const calcAmountDue = (total: string, paid: string): string =>
    ((toPaise(parseFloat(total) || 0) - toPaise(Number(paid || 0))) / 100).toFixed(2);
