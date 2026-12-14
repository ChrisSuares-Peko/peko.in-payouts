import type { ReactNode } from 'react';

import { ShopOutlined } from '@ant-design/icons';
import { Flex, Input, Select, Switch, Tooltip, Typography } from 'antd';
import type { ColumnsType } from 'antd/lib/table';

import ExportStatusCell from './ExportStatusCell';
import MappingStatusCell from './MappingStatusCell';
import { SelectOption } from '../../hooks/useChart';
import { ExportRow, GstState, MappingField, RowBucket, RowDraft } from '../../types';
import { awaitingOriginal, kindMeta } from '../../utils/entries';
import { dateOnly, money } from '../../utils/format';
import {
    accountSides,
    GST_TREATMENTS,
    gstApplies,
    isLocked,
    isSuggestedField,
    isSuggestedRow,
    taxApplies,
    isValidGstin,
    isValidHsnOrSac,
} from '../../utils/mapping';
import SparkleIcon from '../common/SparkleIcon';
import StatusPill from '../common/StatusPill';

const { Text } = Typography;

export interface ColumnContext {
    drafts: Record<string, RowDraft>;
    accountOptions: SelectOption[];
    bankOptions: SelectOption[];
    vendorOptions: SelectOption[];
    taxOptions: SelectOption[];
    states: GstState[];
    retrying: string | null;
    bucketOf: (row: ExportRow) => RowBucket;
    onField: (rowKey: string, field: MappingField, value: unknown) => void;
    onRetry: (row: ExportRow) => void;
}

export interface CellHelpers {
    select: (
        row: ExportRow,
        field: MappingField,
        options: SelectOption[],
        placeholder: string,
        mandatory: boolean
    ) => ReactNode;
    accountOptions: SelectOption[];
    bankOptions: SelectOption[];
}

export interface ColumnSpec {
    title: ReactNode;
    width?: number;
    render: (row: ExportRow, cells: CellHelpers) => ReactNode;
}

export interface ColumnOverrides {
    transaction?: (row: ExportRow) => ReactNode;
    debit?: ColumnSpec;
    credit?: ColumnSpec;
}

const required = (label: string) => (
    <span>
        <span className="text-danger">*</span> {label}
    </span>
);

const notApplicable = <Text className="text-textGreyLight">—</Text>;

const SUGGESTED_SELECT =
    '[&_.ant-select-selector]:!border-[#d3adf7] [&_.ant-select-selector]:!bg-[#f9f0ff] [&_.ant-select-selector]:!pl-7';
const SUGGESTED_INPUT = '!border-[#d3adf7] !bg-[#f9f0ff]';
const SUGGESTED_ICON = 'text-[#722ed1]';

export const buildColumns = (
    context: ColumnContext,
    overrides: ColumnOverrides = {}
): ColumnsType<ExportRow> => {
    const draftOf = (row: ExportRow) => context.drafts[row.rowKey];

    const selectCell = (
        row: ExportRow,
        field: MappingField,
        options: SelectOption[],
        placeholder: string,
        mandatory: boolean,
        {
            gstOnly = false,
            taxOnly = false,
            noneLabel,
        }: { gstOnly?: boolean; taxOnly?: boolean; noneLabel?: string } = {}
    ) => {
        const draft = draftOf(row);
        if (!draft || !row.exportable) return notApplicable;
        if (gstOnly && !gstApplies(row)) return notApplicable;
        if (taxOnly && !taxApplies(row)) return notApplicable;
        const value = draft.mapping[field] as string | null;
        const list = noneLabel ? [{ value: '', label: noneLabel }, ...options] : options;
        const suggested = isSuggestedField(row, draft, field);
        const select = (
            <Select
                showSearch
                allowClear={!mandatory && !noneLabel}
                optionFilterProp="label"
                aria-label={placeholder}
                className={`w-full ${suggested ? SUGGESTED_SELECT : ''}`}
                status={mandatory && !value ? 'error' : undefined}
                placeholder={placeholder}
                disabled={isLocked(row)}
                value={value ?? (noneLabel ? '' : undefined)}
                options={list}
                popupMatchSelectWidth={false}
                onChange={next => context.onField(row.rowKey, field, next || null)}
            />
        );
        if (!suggested) return select;
        return (
            <div className="relative">
                {select}
                <SparkleIcon
                    className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 ${SUGGESTED_ICON}`}
                />
            </div>
        );
    };

    const stateCell = (
        row: ExportRow,
        field: 'sourceOfSupply' | 'destinationOfSupply',
        label: string
    ) =>
        selectCell(
            row,
            field,
            context.states.map(state => ({
                value: state.code,
                label: `${state.name} (${state.code})`,
            })),
            label,
            false,
            { gstOnly: true }
        );

    const inputCell = (
        row: ExportRow,
        field: 'hsnOrSac' | 'gstin' | 'description',
        label: string,
        maxLength: number,
        valid: (value: string) => boolean,
        gstOnly: boolean,
        transform: (value: string) => string = value => value
    ) => {
        const draft = draftOf(row);
        if (!draft || !row.exportable) return notApplicable;
        if (gstOnly && !gstApplies(row)) return notApplicable;
        const value = draft.mapping[field];
        const suggested = isSuggestedField(row, draft, field);
        return (
            <Input
                aria-label={label}
                placeholder={label}
                maxLength={maxLength}
                className={suggested ? SUGGESTED_INPUT : undefined}
                prefix={suggested ? <SparkleIcon className={SUGGESTED_ICON} /> : undefined}
                disabled={isLocked(row)}
                status={valid(value) ? undefined : 'error'}
                value={value}
                onChange={event =>
                    context.onField(row.rowKey, field, transform(event.target.value))
                }
            />
        );
    };

    const cells: CellHelpers = {
        select: (row, field, options, placeholder, mandatory) =>
            selectCell(row, field, options, placeholder, mandatory),
        accountOptions: context.accountOptions,
        bankOptions: context.bankOptions,
    };

    const sideColumn = (
        key: 'debit' | 'credit',
        fallback: ColumnsType<ExportRow>[number],
        spec?: ColumnSpec
    ): ColumnsType<ExportRow>[number] =>
        spec
            ? {
                  key,
                  title: spec.title,
                  width: spec.width ?? 220,
                  render: (_, row) => spec.render(row, cells),
              }
            : fallback;

    return [
        {
            key: 'transaction',
            title: 'Transaction',
            fixed: 'left',
            width: 320,
            render: (_, row) => {
                if (overrides.transaction) return overrides.transaction(row);
                const meta = kindMeta(row.kind);

                return (
                    <Flex vertical className="min-w-0">
                        <Flex align="center" gap={8} wrap className="min-w-0">
                            <Text className="font-medium text-textHeadings">{row.operator}</Text>
                            <Tooltip title={meta.description}>
                                <span className="inline-flex">
                                    <StatusPill
                                        size="sm"
                                        tone={meta.tone}
                                        label={row.kindLabel || meta.label}
                                    />
                                </span>
                            </Tooltip>
                        </Flex>
                        {row.vendorName && (
                            <Text className="flex items-center gap-1 text-xs text-textHeadings">
                                <ShopOutlined className="text-textGreyLight" />
                                <span className="truncate">{row.vendorName}</span>
                            </Text>
                        )}
                        <Text className="text-xs text-textBody">
                            {row.serviceCategory ?? '—'} · {row.paymentMode ?? '—'}
                        </Text>
                        <Text className="text-xs text-textBody">#{row.corporateTxnId}</Text>
                        {awaitingOriginal(row) && (
                            <Text className="text-xs text-warning">Export the original first</Text>
                        )}
                    </Flex>
                );
            },
        },
        {
            key: 'date',
            title: 'Date',
            width: 130,
            render: (_, row) => <Text className="text-textHeadings">{dateOnly(row.date)}</Text>,
        },
        {
            key: 'amount',
            title: 'Amount',
            width: 120,
            align: 'right',
            render: (_, row) => (
                <Text className="font-medium text-textHeadings">{money(row.amount)}</Text>
            ),
        },
        sideColumn(
            'debit',
            {
                key: 'debit',
                title: required('Debit account'),
                width: 220,
                render: (_, row) =>
                    selectCell(
                        row,
                        'debitAccountId',
                        accountSides(row).debit === 'BANK'
                            ? context.bankOptions
                            : context.accountOptions,
                        'Select debit account',
                        true
                    ),
            },
            overrides.debit
        ),
        sideColumn(
            'credit',
            {
                key: 'credit',
                title: required('Credit account'),
                width: 220,
                render: (_, row) =>
                    selectCell(
                        row,
                        'creditAccountId',
                        accountSides(row).credit === 'BANK'
                            ? context.bankOptions
                            : context.accountOptions,
                        'Select credit account',
                        true
                    ),
            },
            overrides.credit
        ),

        {
            key: 'vendor',
            title: 'Vendor',
            width: 200,
            render: (_, row) =>
                selectCell(row, 'vendorId', context.vendorOptions, 'Select vendor', false),
        },
        {
            key: 'gstTreatment',
            title: 'GST treatment',
            width: 180,
            render: (_, row) =>
                selectCell(row, 'gstTreatment', GST_TREATMENTS, 'GST treatment', false, {
                    gstOnly: true,
                }),
        },
        {
            key: 'tax',
            title: 'Tax',
            width: 190,
            render: (_, row) =>
                selectCell(row, 'taxId', context.taxOptions, 'Tax', false, {
                    taxOnly: true,
                    noneLabel: 'No tax',
                }),
        },
        {
            key: 'reverseCharge',
            title: 'Reverse charge',
            width: 140,
            render: (_, row) => {
                const draft = draftOf(row);
                if (!draft || !taxApplies(row)) return notApplicable;
                return (
                    <Flex align="center" gap={6}>
                        <Switch
                            size="small"
                            aria-label="Reverse charge"
                            checked={Boolean(draft.mapping.reverseCharge)}
                            disabled={isLocked(row)}
                            onChange={checked =>
                                context.onField(row.rowKey, 'reverseCharge', checked)
                            }
                        />
                        {isSuggestedField(row, draft, 'reverseCharge') && (
                            <SparkleIcon className={SUGGESTED_ICON} />
                        )}
                    </Flex>
                );
            },
        },
        {
            key: 'sourceOfSupply',
            title: 'Source of supply',
            width: 180,
            render: (_, row) => stateCell(row, 'sourceOfSupply', 'Source of supply'),
        },
        {
            key: 'destinationOfSupply',
            title: 'Destination of supply',
            width: 180,
            render: (_, row) => stateCell(row, 'destinationOfSupply', 'Destination of supply'),
        },
        {
            key: 'hsnOrSac',
            title: 'SAC / HSN',
            width: 130,
            render: (_, row) => inputCell(row, 'hsnOrSac', 'SAC / HSN', 8, isValidHsnOrSac, true),
        },
        {
            key: 'gstin',
            title: 'GSTIN',
            width: 180,
            render: (_, row) =>
                inputCell(row, 'gstin', 'GSTIN', 15, isValidGstin, true, value =>
                    value.toUpperCase()
                ),
        },
        {
            key: 'description',
            title: 'Description',
            width: 220,
            render: (_, row) =>
                inputCell(row, 'description', 'Description', 100, () => true, false),
        },
        {
            key: 'mapping',
            title: 'Mapping',
            width: 140,
            render: (_, row) => (
                <MappingStatusCell
                    bucket={context.bucketOf(row)}
                    suggested={isSuggestedRow(row, draftOf(row))}
                />
            ),
        },
        {
            key: 'status',
            title: 'Export status',
            width: 170,
            render: (_, row) => (
                <ExportStatusCell
                    row={row}
                    retrying={context.retrying === row.entryKey}
                    onRetry={context.onRetry}
                />
            ),
        },
    ];
};
