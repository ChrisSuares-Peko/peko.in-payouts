import { describe, expect, it } from 'vitest';

import {
    ChartTax,
    ChartVendor,
    ExportRow,
    RecordStatus,
    RowDraft,
} from '../../../accountingExport/types';
import {
    accountSides,
    bankSideFixed,
    bulkDirection,
    coaField,
    bulkMixed,
    emptyMapping,
    gstApplies,
    isLocked,
    isValidGstin,
    isSuggestedField,
    isSuggestedRow,
    isValidHsnOrSac,
    readiness,
    rowBucketOf,
    seedDraftFromRow,
    taxApplies,
    toExportItem,
    validateRow,
} from '../../../accountingExport/utils/mapping';

const row = (overrides: Partial<ExportRow> = {}): ExportRow => ({
    rowKey: 'ORDER:1792754962117:SERVICE',
    entryKey: '1792754962117:SERVICE',
    kind: 'SERVICE',
    kindLabel: 'Transaction',
    entryType: 'expense',
    direction: 'OUT',
    exportable: true,
    refundOf: null,
    sourceType: 'ORDER',
    corporateTxnId: '1792754962117',
    orderId: 10,
    transactionId: 77,
    date: '2026-10-23T11:29:00.000Z',
    orderDate: '2026-10-23T11:29:00.000Z',
    operator: 'Shipment Services',
    serviceCategory: 'Shipment Services',
    accessKey: 'ship_rocket',
    ruleKey: 'ORDER:ship_rocket#SERVICE',
    vendorName: 'Courier Partner Pvt Ltd',
    vendorGstNo: '29AAAAA0000A1Z5',
    paymentMode: 'Wallet',
    amount: 163.12,
    orderAmount: 180.82,
    platformFee: 17.7,
    cashback: 2,
    refund: null,
    gst: null,
    defaults: {
        sourceOfSupply: '29',
        destinationOfSupply: '29',
        gstTreatment: 'business_gst',
        gstin: '29AAAAA0000A1Z5',
        description: 'Shipment Services – order 1792754962117',
    },
    suggestedMapping: null,
    dependsOn: null,
    bucket: 'NEEDS_MAPPING',
    record: null,
    ...overrides,
});

const feeRow = (overrides: Partial<ExportRow> = {}) =>
    row({
        rowKey: 'ORDER:1792754962117:PLATFORM_FEE',
        entryKey: '1792754962117:PLATFORM_FEE',
        kind: 'PLATFORM_FEE',
        kindLabel: 'Platform fee',
        vendorName: 'Peko',
        vendorGstNo: null,
        amount: 17.7,
        gst: { ratePct: 18, isInterState: false, igst: 0, cgst: 1.35, sgst: 1.35 },
        defaults: {
            sourceOfSupply: '07',
            destinationOfSupply: '29',
            gstTreatment: 'business_none',
            gstin: null,
            description: 'Peko platform fee – order 1792754962117',
        },
        ...overrides,
    });

const cashbackRow = (overrides: Partial<ExportRow> = {}) =>
    row({
        rowKey: 'ORDER:1792754962117:CASHBACK',
        entryKey: '1792754962117:CASHBACK',
        kind: 'CASHBACK',
        kindLabel: 'Cashback',
        entryType: 'other_income',
        direction: 'IN',
        vendorName: 'Peko',
        vendorGstNo: null,
        amount: 2,
        defaults: {
            sourceOfSupply: '07',
            destinationOfSupply: '29',
            gstTreatment: null,
            gstin: null,
            description: 'Peko cashback – order 1792754962117',
        },
        ...overrides,
    });

const reversalRow = () =>
    row({
        rowKey: 'ORDER:1792754962117:CASHBACK_REVERSAL',
        entryKey: '1792754962117:CASHBACK_REVERSAL',
        kind: 'CASHBACK_REVERSAL',
        kindLabel: 'Cashback reversal',
        entryType: null,
        direction: 'OUT',
        exportable: false,
        refundOf: 'CASHBACK',
        amount: 2,
        bucket: 'INFO',
    });

const draft = (overrides: Partial<RowDraft['mapping']> = {}): RowDraft => ({
    mapping: { ...emptyMapping(), debitAccountId: '6410', creditAccountId: '1150', ...overrides },
    dirty: false,
});

const vendors: ChartVendor[] = [
    { id: 'v1', name: 'Courier Partner Pvt Ltd', gstNo: null },
    { id: 'peko', name: 'Peko', gstNo: null },
];

const taxes: ChartTax[] = [
    { id: 'g18', name: 'GST18', rate: 18, kind: 'GST' },
    { id: 'i18', name: 'IGST18', rate: 18, kind: 'IGST' },
];

function seedRecord(status: RecordStatus): NonNullable<ExportRow['record']> {
    return {
        id: 'rec-1',
        status,
        batchId: null,
        mapping: null,
        providerEntryId: null,
        parentEntryId: null,
        errorMessage: null,
        errorHint: null,
        errorAt: null,
        exportedAt: null,
        attempts: 1,
    };
}

describe('readiness and validation', () => {
    it('needs both accounts plus a valid GSTIN and HSN on expense rows', () => {
        expect(readiness(row(), draft())).toBe('READY');
        expect(readiness(row(), draft({ debitAccountId: null }))).toBe('NEEDS_MAPPING');
        expect(readiness(row(), draft({ gstin: 'BAD' }))).toBe('NEEDS_MAPPING');
        expect(readiness(row(), draft({ hsnOrSac: '12' }))).toBe('NEEDS_MAPPING');
        expect(
            validateRow(row(), draft({ creditAccountId: null, gstin: 'BAD', hsnOrSac: 'abc' }))
        ).toEqual([
            'Pick a credit account',
            'Enter a valid 15-character GSTIN',
            'Enter a 4 to 8 digit HSN/SAC code',
        ]);
    });

    it('ignores the GST fields on money-in rows and refuses info-only rows', () => {
        expect(readiness(cashbackRow(), draft({ gstin: 'BAD', hsnOrSac: 'x' }))).toBe('READY');
        expect(validateRow(reversalRow(), draft())).toEqual([
            'This row is listed for your records only',
        ]);
    });

    it('validates GSTINs and HSN/SAC codes', () => {
        expect(isValidGstin('')).toBe(true);
        expect(isValidGstin('29AAAAA0000A1Z5')).toBe(true);
        expect(isValidGstin('29aaaaa0000a1z5')).toBe(true);
        expect(isValidGstin('123')).toBe(false);
        expect(isValidHsnOrSac('')).toBe(true);
        expect(isValidHsnOrSac('996812')).toBe(true);
        expect(isValidHsnOrSac('99')).toBe(false);
        expect(isValidHsnOrSac('99681A')).toBe(false);
    });
});

describe('account sides and locks', () => {
    it('puts the bank on the credit of expenses and on the debit of money-in rows', () => {
        expect(accountSides(row())).toEqual({ debit: 'ALL', credit: 'BANK' });
        expect(accountSides(cashbackRow())).toEqual({ debit: 'BANK', credit: 'ALL' });
    });

    it('locks exported, queued and info-only rows', () => {
        expect(isLocked(row())).toBe(false);
        expect(isLocked(row({ record: seedRecord('EXPORTED') }))).toBe(true);
        expect(isLocked(row({ record: seedRecord('PENDING') }))).toBe(true);
        expect(isLocked(row({ record: seedRecord('FAILED') }))).toBe(false);
        expect(isLocked(reversalRow())).toBe(true);
    });
});

describe('seedDraftFromRow', () => {
    it('starts from the row defaults, the vendor matched by name and the tax matched from the order GST', () => {
        const seeded = seedDraftFromRow(feeRow(), { vendors, taxes });

        expect(seeded.mapping).toEqual({
            debitAccountId: null,
            creditAccountId: null,
            vendorId: 'peko',
            taxId: 'g18',
            gstTreatment: 'business_none',
            sourceOfSupply: '07',
            destinationOfSupply: '29',
            hsnOrSac: '',
            gstin: '',
            reverseCharge: false,
            description: 'Peko platform fee – order 1792754962117',
        });
        expect(seeded.dirty).toBe(false);
        expect(seedDraftFromRow(row()).mapping).toMatchObject({
            vendorId: null,
            taxId: null,
            gstin: '29AAAAA0000A1Z5',
            gstTreatment: 'business_gst',
        });
        expect(seedDraftFromRow(cashbackRow(), { vendors, taxes }).mapping).toMatchObject({
            vendorId: 'peko',
            taxId: null,
            gstTreatment: null,
        });
    });

    it('applies a saved rule and falls back to the defaults for what the rule leaves blank', () => {
        const seeded = seedDraftFromRow(
            row({
                suggestedMapping: {
                    debitAccountId: '6410',
                    debitAccountName: 'Freight',
                    creditAccountId: '1150',
                    creditAccountName: 'Wallet',
                    vendorId: 'v1',
                    vendorName: 'Courier',
                    taxId: null,
                    taxLabel: null,
                    gstTreatment: null,
                    sourceOfSupply: null,
                    destinationOfSupply: '33',
                    hsnOrSac: '996812',
                    gstin: null,
                    reverseCharge: true,
                    description: 'Shipment – order 1792754962117',
                },
            }),
            { vendors, taxes }
        );

        expect(seeded.mapping).toEqual({
            debitAccountId: '6410',
            creditAccountId: '1150',
            vendorId: 'v1',
            taxId: null,
            gstTreatment: 'business_gst',
            sourceOfSupply: '29',
            destinationOfSupply: '33',
            hsnOrSac: '996812',
            gstin: '29AAAAA0000A1Z5',
            reverseCharge: true,
            description: 'Shipment – order 1792754962117',
        });
    });

    it('prefers the exported record over the suggestion', () => {
        const seeded = seedDraftFromRow(
            row({
                suggestedMapping: {
                    debitAccountId: 'other',
                    debitAccountName: null,
                    creditAccountId: 'other',
                    creditAccountName: null,
                    vendorId: null,
                    vendorName: null,
                    taxId: null,
                    taxLabel: null,
                    gstTreatment: null,
                    sourceOfSupply: null,
                    destinationOfSupply: null,
                    hsnOrSac: null,
                    gstin: null,
                    description: '',
                },
                record: {
                    ...seedRecord('EXPORTED'),
                    mapping: {
                        debitAccountId: '6410',
                        debitAccountName: null,
                        creditAccountId: '1150',
                        creditAccountName: null,
                        vendorId: 'v1',
                        vendorName: null,
                        taxId: 'i18',
                        taxLabel: 'IGST18 (18%)',
                        gstTreatment: 'business_gst',
                        sourceOfSupply: '29',
                        destinationOfSupply: '29',
                        hsnOrSac: null,
                        gstin: '29AAAAA0000A1Z5',
                        description: 'Exported',
                    },
                },
            })
        );

        expect(seeded.mapping).toMatchObject({
            debitAccountId: '6410',
            taxId: 'i18',
            gstin: '29AAAAA0000A1Z5',
            hsnOrSac: '',
            description: 'Exported',
        });
    });
});

describe('toExportItem', () => {
    it('serialises an expense row with its GST details', () => {
        const item = toExportItem(
            row(),
            draft({
                gstin: '29aaaaa0000a1z5',
                taxId: 'g18',
                hsnOrSac: ' 996812 ',
                gstTreatment: 'business_gst',
                sourceOfSupply: '29',
                destinationOfSupply: '27',
            })
        );

        expect(item).toEqual({
            rowKey: 'ORDER:1792754962117:SERVICE',
            sourceType: 'ORDER',
            corporateTxnId: '1792754962117',
            kind: 'SERVICE',
            mapping: {
                debitAccountId: '6410',
                creditAccountId: '1150',
                vendorId: null,
                taxId: 'g18',
                gstTreatment: 'business_gst',
                sourceOfSupply: '29',
                destinationOfSupply: '27',
                hsnOrSac: '996812',
                gstin: '29AAAAA0000A1Z5',
                reverseCharge: false,
                description: 'Shipment Services – order 1792754962117',
            },
            saveAsRule: true,
        });
    });

    it('drops the GST fields on money-in rows', () => {
        const item = toExportItem(
            cashbackRow(),
            draft({
                debitAccountId: '1150',
                creditAccountId: '4200',
                taxId: 'g18',
                gstin: '29AAAAA0000A1Z5',
                description: 'Cashback',
            })
        );

        expect(item.kind).toBe('CASHBACK');
        expect(item.mapping).toEqual({
            debitAccountId: '1150',
            creditAccountId: '4200',
            vendorId: null,
            taxId: null,
            gstTreatment: null,
            sourceOfSupply: null,
            destinationOfSupply: null,
            hsnOrSac: null,
            gstin: null,
            reverseCharge: false,
            description: 'Cashback',
        });
    });
});

describe('registered business without a GSTIN', () => {
    it('is not ready until the GSTIN is typed or the treatment changes', () => {
        expect(readiness(row(), draft({ gstTreatment: 'business_gst', gstin: '' }))).toBe(
            'NEEDS_MAPPING'
        );
        expect(validateRow(row(), draft({ gstTreatment: 'business_gst', gstin: '' }))).toContain(
            "Enter the vendor's GSTIN for a registered business, or change the GST treatment"
        );
        expect(readiness(row(), draft({ gstTreatment: 'business_none', gstin: '' }))).toBe('READY');
        expect(readiness(cashbackRow(), draft({ gstTreatment: 'business_gst', gstin: '' }))).toBe(
            'READY'
        );
    });
});

describe('reverse charge', () => {
    it('needs a tax once the toggle is on, only where GST applies', () => {
        expect(readiness(row(), draft({ reverseCharge: true, taxId: null }))).toBe('NEEDS_MAPPING');
        expect(validateRow(row(), draft({ reverseCharge: true, taxId: null }))).toContain(
            'Pick the tax to apply under reverse charge'
        );
        expect(readiness(row(), draft({ reverseCharge: true, taxId: 'g18' }))).toBe('READY');
        expect(readiness(cashbackRow(), draft({ reverseCharge: true, taxId: null }))).toBe('READY');
    });

    it('is sent with the tax on expense rows and dropped on money-in rows', () => {
        expect(
            toExportItem(row(), draft({ reverseCharge: true, taxId: 'g18' })).mapping
        ).toMatchObject({ taxId: 'g18', reverseCharge: true });
        expect(
            toExportItem(
                cashbackRow(),
                draft({ debitAccountId: '1150', creditAccountId: '4200', reverseCharge: true })
            ).mapping.reverseCharge
        ).toBe(false);
    });
});

describe('suggested state', () => {
    it('marks an untouched row seeded from a suggestion and only the fields the rule filled', () => {
        const suggestedRow = row({
            suggestedMapping: {
                debitAccountId: '6410',
                debitAccountName: null,
                creditAccountId: '1150',
                creditAccountName: null,
                vendorId: null,
                vendorName: null,
                taxId: null,
                taxLabel: null,
                gstTreatment: null,
                sourceOfSupply: null,
                destinationOfSupply: null,
                hsnOrSac: null,
                gstin: null,
                reverseCharge: true,
                description: 'Shipment – order 1792754962117',
            },
        });
        const seeded = seedDraftFromRow(suggestedRow);

        expect(isSuggestedRow(suggestedRow, seeded)).toBe(true);
        expect(isSuggestedField(suggestedRow, seeded, 'debitAccountId')).toBe(true);
        expect(isSuggestedField(suggestedRow, seeded, 'reverseCharge')).toBe(true);
        expect(isSuggestedField(suggestedRow, seeded, 'description')).toBe(true);
        expect(isSuggestedField(suggestedRow, seeded, 'vendorId')).toBe(false);
        expect(isSuggestedField(suggestedRow, seeded, 'hsnOrSac')).toBe(false);
        expect(isSuggestedRow(suggestedRow, { ...seeded, dirty: true })).toBe(false);
        expect(isSuggestedRow(suggestedRow, undefined)).toBe(false);
        expect(isSuggestedRow(row(), seedDraftFromRow(row()))).toBe(false);
        expect(isSuggestedRow({ ...suggestedRow, record: seedRecord('EXPORTED') }, seeded)).toBe(
            false
        );
    });
});

describe('expense refund rows', () => {
    const refundRow = (overrides: Partial<ExportRow> = {}) =>
        row({
            rowKey: 'ORDER:1792754962117:SERVICE_REFUND',
            entryKey: '1792754962117:SERVICE_REFUND',
            kind: 'SERVICE_REFUND',
            kindLabel: 'Refund',
            entryType: 'expense_refund',
            direction: 'IN',
            refundOf: 'SERVICE',
            ...overrides,
        });

    it('takes the tax, the reverse charge choice and the GST details like an expense', () => {
        expect(taxApplies(refundRow())).toBe(true);
        expect(gstApplies(refundRow())).toBe(true);
        expect(gstApplies(cashbackRow())).toBe(false);

        const item = toExportItem(
            refundRow(),
            draft({
                debitAccountId: '1150',
                creditAccountId: '6410',
                taxId: 'g18',
                reverseCharge: true,
                gstin: '29AAAAA0000A1Z5',
                hsnOrSac: '996812',
            })
        );
        expect(item.mapping).toMatchObject({
            taxId: 'g18',
            reverseCharge: true,
            gstin: '29AAAAA0000A1Z5',
            hsnOrSac: '996812',
        });
    });

    it('needs a tax once reverse charge is on and seeds the tax from the original export', () => {
        expect(readiness(refundRow(), draft({ reverseCharge: true, taxId: null }))).toBe(
            'NEEDS_MAPPING'
        );
        expect(validateRow(refundRow(), draft({ reverseCharge: true, taxId: null }))).toContain(
            'Pick the tax to apply under reverse charge'
        );
        const seeded = seedDraftFromRow(
            refundRow({
                suggestedMapping: {
                    debitAccountId: '1150',
                    debitAccountName: null,
                    creditAccountId: '6410',
                    creditAccountName: null,
                    vendorId: 'v1',
                    vendorName: null,
                    taxId: 'i18',
                    taxLabel: null,
                    gstTreatment: null,
                    sourceOfSupply: null,
                    destinationOfSupply: null,
                    hsnOrSac: null,
                    gstin: null,
                    reverseCharge: false,
                    description: 'Refund',
                },
            })
        );
        expect(seeded.mapping.taxId).toBe('i18');
    });
});

describe('bulk helpers and buckets', () => {
    it('flags mixed values and mixed directions', () => {
        expect(bulkMixed([draft(), draft()], 'debitAccountId')).toBe(false);
        expect(bulkMixed([draft(), draft({ debitAccountId: '6150' })], 'debitAccountId')).toBe(
            true
        );
        expect(bulkMixed([draft({ taxId: 'g18' }), draft({ taxId: null })], 'taxId')).toBe(true);
        expect(bulkDirection([])).toBeNull();
        expect(bulkDirection([row(), feeRow()])).toBe('OUT');
        expect(bulkDirection([row(), cashbackRow()])).toBe('MIXED');
    });

    it('derives the row bucket from the record first, then the draft', () => {
        expect(rowBucketOf(row({ record: seedRecord('FAILED') }), draft())).toBe('FAILED');
        expect(rowBucketOf(row({ record: seedRecord('PENDING') }), draft())).toBe('EXPORTED');
        expect(rowBucketOf(reversalRow(), draft())).toBe('INFO');
        expect(rowBucketOf(row(), draft({ debitAccountId: null }))).toBe('NEEDS_MAPPING');
        expect(rowBucketOf(row(), undefined)).toBe('NEEDS_MAPPING');
        expect(rowBucketOf(row(), draft())).toBe('READY');
    });
});

describe('card rows', () => {
    const cardRow = (overrides: Partial<ExportRow> = {}): ExportRow => ({
        ...row(),
        rowKey: 'CARD:CC000009:CARD_SPEND',
        entryKey: 'CC000009:CARD_SPEND',
        kind: 'CARD_SPEND',
        kindLabel: 'Card spend',
        sourceType: 'CARD',
        corporateTxnId: 'CC000009',
        orderId: null,
        transactionId: null,
        operator: 'Swiggy',
        serviceCategory: 'Food & Dining',
        accessKey: null,
        ruleKey: 'CARD:MERCHANT:swiggy#CARD_SPEND',
        vendorName: null,
        vendorGstNo: null,
        paymentMode: 'RuPay card',
        amount: 450.5,
        orderAmount: 450.5,
        platformFee: 0,
        cashback: 0,
        gst: null,
        defaults: {
            sourceOfSupply: null,
            destinationOfSupply: '29',
            gstTreatment: 'business_none',
            gstin: null,
            description: 'Swiggy – card 1234 – CC000009',
        },
        suggestedMapping: null,
        bucket: 'NEEDS_MAPPING',
        record: null,
        card: {
            last4: '1234',
            member: 'Asha',
            holderId: '42',
            merchant: 'Swiggy',
            merchantCity: null,
            category: 'Food & Dining',
            channel: 'RUPAY',
            approval: 'Pending',
            approvalReason: null,
            parentCorporateTxnId: null,
            statusLabel: 'Completed',
        },
        ...overrides,
    });
    const cardRefund = (): ExportRow =>
        cardRow({
            rowKey: 'CARD:CC000010:CARD_REFUND',
            entryKey: 'CC000010:CARD_REFUND',
            kind: 'CARD_REFUND',
            kindLabel: 'Card refund',
            entryType: 'expense_refund',
            direction: 'IN',
            refundOf: 'CARD_SPEND',
            corporateTxnId: 'CC000010',
        });
    const draftOf = (mapping: Partial<RowDraft['mapping']>): RowDraft => ({
        mapping: { ...emptyMapping(), ...mapping },
        dirty: true,
    });

    it('fixes the bank side and needs only the expense account', () => {
        expect(bankSideFixed(cardRow())).toBe(true);
        expect(bankSideFixed(row())).toBe(false);
        expect(coaField(cardRow())).toBe('debitAccountId');
        expect(coaField(cardRefund())).toBe('creditAccountId');
        expect(readiness(cardRow(), draftOf({ debitAccountId: '6210' }))).toBe('READY');
        expect(validateRow(cardRow(), draftOf({ debitAccountId: '6210' }))).toEqual([]);
        expect(validateRow(cardRow(), draftOf({}))).toEqual(['Pick an expense account']);
        expect(validateRow(cardRow(), draftOf({ debitAccountId: '6210', gstin: 'nope' }))).toEqual([
            'Enter a valid 15-character GSTIN',
        ]);
    });

    it('serialises a card spend with the expense account alone and keeps its GST details', () => {
        const item = toExportItem(
            cardRow(),
            draftOf({
                debitAccountId: '6210',
                vendorId: 'v1',
                taxId: 't5',
                gstTreatment: 'business_gst',
                gstin: '29aaaaa0000a1z5',
                destinationOfSupply: '29',
                description: '',
            })
        );

        expect(item).toEqual({
            rowKey: 'CARD:CC000009:CARD_SPEND',
            sourceType: 'CARD',
            corporateTxnId: 'CC000009',
            kind: 'CARD_SPEND',
            mapping: {
                accountId: '6210',
                vendorId: 'v1',
                taxId: 't5',
                gstTreatment: 'business_gst',
                sourceOfSupply: null,
                destinationOfSupply: '29',
                hsnOrSac: null,
                gstin: '29AAAAA0000A1Z5',
                reverseCharge: false,
                description: 'Swiggy – card 1234 – CC000009',
            },
            saveAsRule: true,
        });
    });

    it('takes the expense account from the credit side on a card refund', () => {
        const item = toExportItem(
            cardRefund(),
            draftOf({ debitAccountId: '1150', creditAccountId: '6210' })
        );

        expect(item.sourceType).toBe('CARD');
        expect(item.mapping).toMatchObject({ accountId: '6210' });
        expect(readiness(cardRefund(), draftOf({ creditAccountId: '6210' }))).toBe('READY');
        expect(validateRow(cardRefund(), draftOf({ debitAccountId: '1150' }))).toEqual([
            'Pick an expense account',
        ]);
    });
});
