import {
    BulkField,
    ChartTax,
    ChartVendor,
    EntryDirection,
    ExportItem,
    ExportRow,
    GstTreatment,
    MappingField,
    RowBucket,
    RowDraft,
    RowGst,
    RowMapping,
} from '../types';

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const HSN_SAC_REGEX = /^[0-9]{4,8}$/;

export const GST_TREATMENTS: { value: GstTreatment; label: string }[] = [
    { value: 'business_gst', label: 'Registered business' },
    { value: 'business_none', label: 'Unregistered business' },
    { value: 'overseas', label: 'Overseas' },
    { value: 'consumer', label: 'Consumer' },
];

export interface ChartLookups {
    vendors: ChartVendor[];
    taxes: ChartTax[];
}

export const EMPTY_LOOKUPS: ChartLookups = { vendors: [], taxes: [] };

export const round2 = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

export const emptyMapping = (): RowMapping => ({
    debitAccountId: null,
    creditAccountId: null,
    vendorId: null,
    taxId: null,
    gstTreatment: null,
    sourceOfSupply: null,
    destinationOfSupply: null,
    hsnOrSac: '',
    gstin: '',
    reverseCharge: false,
    description: '',
});

export const isValidGstin = (value: string | null | undefined) =>
    !value || GSTIN_REGEX.test(value.trim().toUpperCase());

export const isValidHsnOrSac = (value: string | null | undefined) =>
    !value || HSN_SAC_REGEX.test(value.trim());

export const gstApplies = (row: Pick<ExportRow, 'exportable' | 'direction' | 'entryType'>) =>
    row.exportable && (row.direction === 'OUT' || row.entryType === 'expense_refund');

export const taxApplies = gstApplies;

export const isLocked = (row: ExportRow) =>
    !row.exportable || row.record?.status === 'EXPORTED' || row.record?.status === 'PENDING';

export const bankSideFixed = (row: Pick<ExportRow, 'sourceType'>) => row.sourceType === 'CARD';

export const coaField = (
    row: Pick<ExportRow, 'direction'>
): 'debitAccountId' | 'creditAccountId' =>
    row.direction === 'OUT' ? 'debitAccountId' : 'creditAccountId';

export const accountsComplete = (
    row: Pick<ExportRow, 'sourceType' | 'direction'>,
    mapping: Pick<RowMapping, 'debitAccountId' | 'creditAccountId'>
) =>
    bankSideFixed(row)
        ? Boolean(mapping[coaField(row)])
        : Boolean(mapping.debitAccountId && mapping.creditAccountId);

export const accountSides = (row: Pick<ExportRow, 'direction'>) =>
    row.direction === 'OUT'
        ? ({ debit: 'ALL', credit: 'BANK' } as const)
        : ({ debit: 'BANK', credit: 'ALL' } as const);

export const needsGstin = (mapping: Pick<RowMapping, 'gstTreatment' | 'gstin'>) =>
    mapping.gstTreatment === 'business_gst' && !mapping.gstin?.trim();

export const mappingComplete = (
    mapping: RowMapping,
    gst: boolean,
    taxed: boolean = gst,
    accountsOk: boolean = Boolean(mapping.debitAccountId && mapping.creditAccountId)
) =>
    accountsOk &&
    (!gst || (isValidGstin(mapping.gstin) && isValidHsnOrSac(mapping.hsnOrSac))) &&
    (!taxed || (!needsGstin(mapping) && (!mapping.reverseCharge || Boolean(mapping.taxId))));

export const readiness = (
    row: ExportRow,
    draft: RowDraft
): Extract<RowBucket, 'READY' | 'NEEDS_MAPPING'> =>
    mappingComplete(
        draft.mapping,
        gstApplies(row),
        taxApplies(row),
        accountsComplete(row, draft.mapping)
    )
        ? 'READY'
        : 'NEEDS_MAPPING';

export const validateRow = (row: ExportRow, draft: RowDraft): string[] => {
    const problems: string[] = [];
    if (!row.exportable) problems.push('This row is listed for your records only');
    if (bankSideFixed(row)) {
        if (!draft.mapping[coaField(row)]) problems.push('Pick an expense account');
    } else {
        if (!draft.mapping.debitAccountId) problems.push('Pick a debit account');
        if (!draft.mapping.creditAccountId) problems.push('Pick a credit account');
    }

    if (gstApplies(row)) {
        if (!isValidGstin(draft.mapping.gstin)) problems.push('Enter a valid 15-character GSTIN');
        if (!isValidHsnOrSac(draft.mapping.hsnOrSac))
            problems.push('Enter a 4 to 8 digit HSN/SAC code');
    }
    if (taxApplies(row) && draft.mapping.reverseCharge && !draft.mapping.taxId)
        problems.push('Pick the tax to apply under reverse charge');
    if (taxApplies(row) && needsGstin(draft.mapping))
        problems.push(
            "Enter the vendor's GSTIN for a registered business, or change the GST treatment"
        );
    return problems;
};

export const suggestedTaxId = (gst: RowGst | null, taxes: ChartTax[]): string | null => {
    if (!gst?.ratePct) return null;
    const kind = gst.isInterState ? 'IGST' : 'GST';
    const rate = gst.ratePct;
    return taxes.find(tax => tax.kind === kind && Math.abs(tax.rate - rate) < 0.001)?.id ?? null;
};

export const vendorIdByName = (name: string | null, vendors: ChartVendor[]): string | null => {
    if (!name) return null;
    const key = name.trim().toLowerCase();
    return vendors.find(vendor => vendor.name.trim().toLowerCase() === key)?.id ?? null;
};

export const seedDraftFromRow = (row: ExportRow, chart: ChartLookups = EMPTY_LOOKUPS): RowDraft => {
    const taxed = taxApplies(row);
    const record = row.record?.mapping;
    if (record) {
        return {
            mapping: {
                debitAccountId: record.debitAccountId,
                creditAccountId: record.creditAccountId,
                vendorId: record.vendorId ?? null,
                taxId: record.taxId ?? null,
                gstTreatment: record.gstTreatment ?? row.defaults.gstTreatment,
                sourceOfSupply: record.sourceOfSupply ?? row.defaults.sourceOfSupply,
                destinationOfSupply: record.destinationOfSupply ?? row.defaults.destinationOfSupply,
                hsnOrSac: record.hsnOrSac ?? '',
                gstin: record.gstin ?? '',
                reverseCharge: taxed && Boolean(record.reverseCharge),
                description: record.description || row.defaults.description,
            },
            dirty: false,
        };
    }
    const suggested = row.suggestedMapping;
    if (suggested) {
        return {
            mapping: {
                debitAccountId: suggested.debitAccountId,
                creditAccountId: suggested.creditAccountId,
                vendorId: suggested.vendorId ?? vendorIdByName(row.vendorName, chart.vendors),
                taxId: taxed ? (suggested.taxId ?? suggestedTaxId(row.gst, chart.taxes)) : null,
                gstTreatment: suggested.gstTreatment ?? row.defaults.gstTreatment,
                sourceOfSupply: suggested.sourceOfSupply ?? row.defaults.sourceOfSupply,
                destinationOfSupply:
                    suggested.destinationOfSupply ?? row.defaults.destinationOfSupply,
                hsnOrSac: suggested.hsnOrSac ?? '',
                gstin: suggested.gstin ?? row.defaults.gstin ?? '',
                reverseCharge: taxed && Boolean(suggested.reverseCharge),
                description: suggested.description || row.defaults.description,
            },
            dirty: false,
        };
    }
    return {
        mapping: {
            ...emptyMapping(),
            vendorId: vendorIdByName(row.vendorName, chart.vendors),
            taxId: taxed ? suggestedTaxId(row.gst, chart.taxes) : null,
            gstTreatment: row.defaults.gstTreatment,
            sourceOfSupply: row.defaults.sourceOfSupply,
            destinationOfSupply: row.defaults.destinationOfSupply,
            gstin: row.defaults.gstin ?? '',
            description: row.defaults.description,
        },
        dirty: false,
    };
};

const exportDetails = (row: ExportRow, draft: RowDraft) => {
    const gst = gstApplies(row);
    const taxed = taxApplies(row);
    return {
        vendorId: draft.mapping.vendorId || null,
        taxId: taxed ? draft.mapping.taxId || null : null,
        gstTreatment: gst ? draft.mapping.gstTreatment : null,
        sourceOfSupply: gst ? draft.mapping.sourceOfSupply || null : null,
        destinationOfSupply: gst ? draft.mapping.destinationOfSupply || null : null,
        hsnOrSac: gst && draft.mapping.hsnOrSac ? draft.mapping.hsnOrSac.trim() : null,
        gstin: gst && draft.mapping.gstin ? draft.mapping.gstin.trim().toUpperCase() : null,
        reverseCharge: taxed && Boolean(draft.mapping.reverseCharge),
        description: draft.mapping.description || row.defaults.description,
    };
};

export const toExportItem = (row: ExportRow, draft: RowDraft): ExportItem => {
    if (row.sourceType === 'CARD') {
        return {
            rowKey: row.rowKey,
            sourceType: 'CARD',
            corporateTxnId: row.corporateTxnId,
            kind: row.kind,
            mapping: {
                accountId: draft.mapping[coaField(row)] ?? '',
                ...exportDetails(row, draft),
            },
            saveAsRule: true,
        };
    }
    return {
        rowKey: row.rowKey,
        sourceType: row.sourceType,
        corporateTxnId: row.corporateTxnId,
        kind: row.kind,
        mapping: {
            debitAccountId: draft.mapping.debitAccountId ?? '',
            creditAccountId: draft.mapping.creditAccountId ?? '',
            ...exportDetails(row, draft),
        },
        saveAsRule: true,
    };
};

export const bulkValues = (drafts: RowDraft[], field: BulkField): Set<string> =>
    new Set(drafts.map(draft => String(draft.mapping[field] ?? '')));

export const bulkMixed = (drafts: RowDraft[], field: BulkField) =>
    bulkValues(drafts, field).size > 1;

export const bulkDirection = (rows: ExportRow[]): EntryDirection | 'MIXED' | null => {
    const directions = new Set(rows.map(row => row.direction));
    if (directions.size === 0) return null;
    if (directions.size > 1) return 'MIXED';
    return rows[0].direction;
};

export const rowBucketOf = (row: ExportRow, draft: RowDraft | undefined): RowBucket => {
    if (!row.exportable) return 'INFO';
    if (row.record?.status === 'FAILED') return 'FAILED';
    if (row.record?.status === 'EXPORTED' || row.record?.status === 'PENDING') return 'EXPORTED';
    if (!draft) return row.bucket;
    return readiness(row, draft);
};

export const isSuggestedRow = (row: ExportRow, draft: RowDraft | undefined) =>
    row.exportable &&
    !row.record &&
    Boolean(row.suggestedMapping) &&
    Boolean(draft) &&
    !draft?.dirty;

export const isSuggestedField = (
    row: ExportRow,
    draft: RowDraft | undefined,
    field: MappingField
) => {
    if (!isSuggestedRow(row, draft)) return false;
    const value = row.suggestedMapping?.[field];
    return value !== null && value !== undefined && value !== '' && value !== false;
};
