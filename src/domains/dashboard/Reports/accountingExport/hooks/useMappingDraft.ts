import { useCallback, useEffect, useMemo, useState } from 'react';

import {
    BulkField,
    ChartTax,
    ChartVendor,
    ExportRow,
    MappingField,
    RowDraft,
    RowMapping,
} from '../types';
import {
    bulkMixed as bulkMixedOf,
    EMPTY_LOOKUPS,
    readiness as readinessOf,
    seedDraftFromRow,
    validateRow as validateRowOf,
} from '../utils/mapping';

export type Drafts = Record<string, RowDraft>;

const MAPPING_FIELDS: MappingField[] = [
    'debitAccountId',
    'creditAccountId',
    'vendorId',
    'taxId',
    'gstTreatment',
    'sourceOfSupply',
    'destinationOfSupply',
    'hsnOrSac',
    'gstin',
    'reverseCharge',
    'description',
];

export const sameMapping = (a: RowMapping, b: RowMapping) =>
    MAPPING_FIELDS.every(field => (a[field] ?? null) === (b[field] ?? null));

export const useMappingDraft = (
    rows: ExportRow[],
    vendors: ChartVendor[] = EMPTY_LOOKUPS.vendors,
    taxes: ChartTax[] = EMPTY_LOOKUPS.taxes
) => {
    const [drafts, setDrafts] = useState<Drafts>({});
    const lookups = useMemo(() => ({ vendors, taxes }), [vendors, taxes]);

    useEffect(() => {
        setDrafts(previous => {
            const next: Drafts = {};
            let changed = Object.keys(previous).length !== rows.length;
            rows.forEach(row => {
                const existing = previous[row.rowKey];
                if (existing?.dirty) {
                    next[row.rowKey] = existing;
                    return;
                }
                const seeded = seedDraftFromRow(row, lookups);
                if (existing && sameMapping(existing.mapping, seeded.mapping)) {
                    next[row.rowKey] = existing;
                    return;
                }
                next[row.rowKey] = seeded;
                changed = true;
            });
            return changed ? next : previous;
        });
    }, [rows, lookups]);

    const rowsByKey = useMemo(() => Object.fromEntries(rows.map(row => [row.rowKey, row])), [rows]);

    const update = useCallback((rowKey: string, updater: (draft: RowDraft) => RowDraft) => {
        setDrafts(previous => {
            const current = previous[rowKey];
            if (!current) return previous;
            return { ...previous, [rowKey]: { ...updater(current), dirty: true } };
        });
    }, []);

    const setField = useCallback(
        (rowKey: string, field: MappingField, value: unknown) =>
            update(rowKey, draft => ({
                ...draft,
                mapping: { ...draft.mapping, [field]: value },
            })),
        [update]
    );

    const applyBulk = useCallback(
        (rowKeys: string[], field: BulkField, value: string | null) => {
            rowKeys.forEach(rowKey =>
                update(rowKey, draft => ({
                    ...draft,
                    mapping: { ...draft.mapping, [field]: value },
                }))
            );
        },
        [update]
    );

    const resetRows = useCallback(
        (rowKeys: string[]) =>
            setDrafts(previous => {
                const next = { ...previous };
                rowKeys.forEach(rowKey => {
                    const row = rowsByKey[rowKey];
                    if (row) next[rowKey] = seedDraftFromRow(row, lookups);
                });
                return next;
            }),
        [rowsByKey, lookups]
    );

    const readiness = useCallback(
        (rowKey: string) => {
            const draft = drafts[rowKey];
            const row = rowsByKey[rowKey];
            if (!draft || !row) return 'NEEDS_MAPPING' as const;
            return readinessOf(row, draft);
        },
        [drafts, rowsByKey]
    );

    const validate = useCallback(
        (rowKey: string) => {
            const draft = drafts[rowKey];
            const row = rowsByKey[rowKey];
            if (!draft || !row) return ['Row not loaded'];
            return validateRowOf(row, draft);
        },
        [drafts, rowsByKey]
    );

    const bulkMixed = useCallback(
        (rowKeys: string[], field: BulkField) =>
            bulkMixedOf(
                rowKeys
                    .map(rowKey => drafts[rowKey])
                    .filter((draft): draft is RowDraft => Boolean(draft)),
                field
            ),
        [drafts]
    );

    return { drafts, setField, applyBulk, resetRows, readiness, validate, bulkMixed };
};
