import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useMappingDraft } from '../../../accountingExport/hooks/useMappingDraft';
import { ChartTax, ChartVendor, ExportRow } from '../../../accountingExport/types';

const row = (rowKey: string, overrides: Partial<ExportRow> = {}): ExportRow => {
    const [sourceType, corporateTxnId, kind] = rowKey.split(':');
    return {
        rowKey,
        entryKey: `${corporateTxnId}:${kind}`,
        kind: kind as ExportRow['kind'],
        kindLabel: kind,
        entryType: 'expense',
        direction: 'OUT',
        exportable: true,
        refundOf: null,
        sourceType: sourceType as ExportRow['sourceType'],
        corporateTxnId,
        orderId: 1,
        transactionId: 1,
        date: '2026-10-23T11:29:00.000Z',
        orderDate: '2026-10-23T11:29:00.000Z',
        operator: 'DTH',
        serviceCategory: 'Utility Payments',
        accessKey: 'dth',
        ruleKey: `ORDER:dth#${kind}`,
        vendorName: 'DTH Operator',
        vendorGstNo: null,
        paymentMode: 'Wallet',
        amount: 120.26,
        orderAmount: 130.26,
        platformFee: 10,
        cashback: 0,
        refund: null,
        gst: null,
        defaults: {
            sourceOfSupply: '29',
            destinationOfSupply: '29',
            gstTreatment: 'business_none',
            gstin: null,
            description: `DTH – order ${corporateTxnId}`,
        },
        suggestedMapping: null,
        dependsOn: null,
        bucket: 'NEEDS_MAPPING',
        record: null,
        ...overrides,
    };
};

const vendors: ChartVendor[] = [{ id: 'peko', name: 'Peko', gstNo: null }];
const taxes: ChartTax[] = [{ id: 'g18', name: 'GST18', rate: 18, kind: 'GST' }];

describe('useMappingDraft', () => {
    it('seeds a draft per row and keeps edited rows when the rows refresh', () => {
        const rows = [row('ORDER:1:SERVICE'), row('ORDER:2:SERVICE')];
        const { result, rerender } = renderHook(({ list }) => useMappingDraft(list), {
            initialProps: { list: rows },
        });

        expect(Object.keys(result.current.drafts)).toEqual(['ORDER:1:SERVICE', 'ORDER:2:SERVICE']);
        expect(result.current.readiness('ORDER:1:SERVICE')).toBe('NEEDS_MAPPING');

        act(() => {
            result.current.setField('ORDER:1:SERVICE', 'debitAccountId', '6230');
            result.current.setField('ORDER:1:SERVICE', 'creditAccountId', '1150');
        });
        expect(result.current.readiness('ORDER:1:SERVICE')).toBe('READY');

        rerender({
            list: [
                row('ORDER:1:SERVICE', { defaults: { ...rows[0].defaults, description: 'x' } }),
                row('ORDER:3:SERVICE'),
            ],
        });
        expect(result.current.drafts['ORDER:1:SERVICE'].mapping.debitAccountId).toBe('6230');
        expect(result.current.drafts['ORDER:3:SERVICE']).toBeDefined();
        expect(result.current.drafts['ORDER:2:SERVICE']).toBeUndefined();
    });

    it('re-seeds a clean draft when the suggested reverse charge changes', () => {
        const suggested = {
            debitAccountId: '6230',
            debitAccountName: null,
            creditAccountId: '1150',
            creditAccountName: null,
            vendorId: null,
            vendorName: null,
            taxId: 'g18',
            taxLabel: null,
            gstTreatment: 'business_none' as const,
            sourceOfSupply: '29',
            destinationOfSupply: '29',
            hsnOrSac: null,
            gstin: null,
            reverseCharge: false,
            description: 'DTH – order 1',
        };
        const { result, rerender } = renderHook(({ list }) => useMappingDraft(list), {
            initialProps: { list: [row('ORDER:1:SERVICE', { suggestedMapping: suggested })] },
        });
        expect(result.current.drafts['ORDER:1:SERVICE'].mapping.reverseCharge).toBe(false);

        rerender({
            list: [
                row('ORDER:1:SERVICE', {
                    suggestedMapping: { ...suggested, reverseCharge: true },
                }),
            ],
        });
        expect(result.current.drafts['ORDER:1:SERVICE'].mapping.reverseCharge).toBe(true);
    });

    it('seeds the vendor and the tax from the chart lookups', () => {
        const fee = row('ORDER:1:PLATFORM_FEE', {
            vendorName: 'Peko',
            gst: { ratePct: 18, isInterState: false, igst: 0, cgst: 0.9, sgst: 0.9 },
        });
        const { result } = renderHook(() => useMappingDraft([fee], vendors, taxes));

        expect(result.current.drafts['ORDER:1:PLATFORM_FEE'].mapping).toMatchObject({
            vendorId: 'peko',
            taxId: 'g18',
            gstTreatment: 'business_none',
            description: 'DTH – order 1',
        });
    });

    it('applies a bulk value and reports mixed values', () => {
        const { result } = renderHook(() =>
            useMappingDraft([row('ORDER:1:SERVICE'), row('ORDER:2:SERVICE')])
        );
        const keys = ['ORDER:1:SERVICE', 'ORDER:2:SERVICE'];

        act(() => result.current.setField('ORDER:2:SERVICE', 'debitAccountId', 'other'));
        expect(result.current.bulkMixed(keys, 'debitAccountId')).toBe(true);

        act(() => result.current.applyBulk(keys, 'debitAccountId', '6230'));
        expect(result.current.drafts['ORDER:1:SERVICE'].mapping.debitAccountId).toBe('6230');
        expect(result.current.drafts['ORDER:2:SERVICE'].mapping.debitAccountId).toBe('6230');
        expect(result.current.bulkMixed(keys, 'debitAccountId')).toBe(false);

        act(() => result.current.applyBulk(['ORDER:1:SERVICE'], 'taxId', 'g18'));
        act(() => result.current.applyBulk(['ORDER:1:SERVICE'], 'taxId', null));
        expect(result.current.drafts['ORDER:1:SERVICE'].mapping.taxId).toBeNull();
        expect(result.current.drafts['ORDER:1:SERVICE'].dirty).toBe(true);
    });

    it('validates against the row direction and resets a draft to its seed', () => {
        const cashback = row('ORDER:1:CASHBACK', { direction: 'IN', entryType: 'other_income' });
        const { result } = renderHook(() => useMappingDraft([cashback]));

        act(() => {
            result.current.setField('ORDER:1:CASHBACK', 'debitAccountId', '1150');
            result.current.setField('ORDER:1:CASHBACK', 'creditAccountId', '4200');
            result.current.setField('ORDER:1:CASHBACK', 'gstin', 'BAD');
        });
        expect(result.current.validate('ORDER:1:CASHBACK')).toEqual([]);
        expect(result.current.validate('missing')).toEqual(['Row not loaded']);

        act(() => result.current.resetRows(['ORDER:1:CASHBACK']));
        expect(result.current.drafts['ORDER:1:CASHBACK'].mapping.debitAccountId).toBeNull();
        expect(result.current.drafts['ORDER:1:CASHBACK'].dirty).toBe(false);
    });
});
