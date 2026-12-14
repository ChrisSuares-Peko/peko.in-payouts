import { describe, expect, it } from 'vitest';

import { applyResult } from '../../../accountingExport/hooks/useExportTransactions';
import { ExportRow } from '../../../accountingExport/types';

const row = (overrides: Partial<ExportRow> = {}): ExportRow =>
    ({
        rowKey: 'ORDER:1:SERVICE',
        entryKey: '1:SERVICE',
        kind: 'SERVICE',
        corporateTxnId: '1',
        exportable: true,
        bucket: 'READY',
        record: null,
        ...overrides,
    }) as ExportRow;

describe('applyResult', () => {
    it('marks a row exported with its Zoho reference as soon as the export answers', () => {
        const next = applyResult(
            row(),
            [
                {
                    rowKey: 'ORDER:1:SERVICE',
                    corporateTxnId: '1',
                    kind: 'SERVICE',
                    status: 'EXPORTED',
                    errorMessage: null,
                    errorHint: null,
                    providerEntryId: 'e1',
                },
            ],
            '2026-11-04T07:00:00.000Z'
        );

        expect(next.bucket).toBe('EXPORTED');
        expect(next.record).toMatchObject({
            status: 'EXPORTED',
            providerEntryId: 'e1',
            exportedAt: '2026-11-04T07:00:00.000Z',
            attempts: 1,
            errorMessage: null,
        });
    });

    it('marks a row failed with the message and hint, matching by transaction and kind when the key is missing', () => {
        const next = applyResult(
            row({
                record: {
                    id: '9',
                    status: 'EXPORTED',
                    batchId: 'b0',
                    mapping: null,
                    providerEntryId: 'old',
                    parentEntryId: null,
                    errorMessage: null,
                    errorHint: null,
                    errorAt: null,
                    exportedAt: '2026-11-01T00:00:00.000Z',
                    attempts: 2,
                },
            }),
            [
                {
                    rowKey: null,
                    corporateTxnId: '1',
                    kind: 'SERVICE',
                    status: 'FAILED',
                    errorMessage: 'GSTIN is mandatory',
                    errorHint: 'Add the GSTIN',
                    providerEntryId: null,
                },
            ],
            '2026-11-04T07:00:00.000Z'
        );

        expect(next.bucket).toBe('FAILED');
        expect(next.record).toMatchObject({
            id: '9',
            status: 'FAILED',
            errorMessage: 'GSTIN is mandatory',
            errorHint: 'Add the GSTIN',
            errorAt: '2026-11-04T07:00:00.000Z',
            attempts: 3,
            providerEntryId: null,
        });
    });

    it('leaves rows alone that were skipped or not part of the export', () => {
        const untouched = row();
        expect(
            applyResult(
                untouched,
                [
                    {
                        rowKey: 'ORDER:2:SERVICE',
                        corporateTxnId: '2',
                        kind: 'SERVICE',
                        status: 'EXPORTED',
                        errorMessage: null,
                        errorHint: null,
                        providerEntryId: 'e2',
                    },
                ],
                'now'
            )
        ).toBe(untouched);
        expect(
            applyResult(
                untouched,
                [
                    {
                        rowKey: 'ORDER:1:SERVICE',
                        corporateTxnId: '1',
                        kind: 'SERVICE',
                        status: 'SKIPPED',
                        errorMessage: 'Already exported',
                        errorHint: null,
                        providerEntryId: null,
                    },
                ],
                'now'
            )
        ).toBe(untouched);
    });
});
