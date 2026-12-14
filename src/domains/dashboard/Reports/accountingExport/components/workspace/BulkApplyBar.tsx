import { useState } from 'react';

import { DownOutlined } from '@ant-design/icons';
import { Button, Flex, Popover, Select, Tooltip, Typography } from 'antd';

import { SelectOption } from '../../hooks/useChart';
import { BulkField, EntryDirection } from '../../types';

const { Text } = Typography;

export type BulkVariant = 'reports' | 'cards';

interface BulkApplyBarProps {
    selectedCount: number;
    direction: EntryDirection | 'MIXED' | null;
    accountOptions: SelectOption[];
    bankOptions: SelectOption[];
    vendorOptions: SelectOption[];
    taxOptions: SelectOption[];
    variant?: BulkVariant;
    isMixed: (field: BulkField) => boolean;
    onApply: (field: BulkField, value: string | null) => void;
    onClear: () => void;
}

interface FieldSpec {
    field: BulkField;
    label: string;
    noun: string;
}

const FIELDS: Record<BulkVariant, FieldSpec[]> = {
    reports: [
        { field: 'debitAccountId', label: 'Debit account', noun: 'debit accounts' },
        { field: 'creditAccountId', label: 'Credit account', noun: 'credit accounts' },
        { field: 'vendorId', label: 'Vendor', noun: 'vendors' },
        { field: 'taxId', label: 'Tax', noun: 'taxes' },
    ],
    cards: [
        { field: 'debitAccountId', label: 'Expense account', noun: 'expense accounts' },
        { field: 'vendorId', label: 'Vendor', noun: 'vendors' },
        { field: 'taxId', label: 'Tax', noun: 'taxes' },
    ],
};

const MIXED_TYPES =
    'Rows of different types are selected. Pick rows of one type to apply an account to all.';
const TAX_OUT_ONLY = 'Tax applies to expense rows only. Deselect cashback and refund rows first.';

const BulkApplyBar = ({
    selectedCount,
    direction,
    accountOptions,
    bankOptions,
    vendorOptions,
    taxOptions,
    variant = 'reports',
    isMixed,
    onApply,
    onClear,
}: BulkApplyBarProps) => {
    const [openField, setOpenField] = useState<BulkField | null>(null);
    const [choice, setChoice] = useState<string | undefined>(undefined);
    const cards = variant === 'cards';

    const optionsFor = (field: BulkField) => {
        if (field === 'debitAccountId') {
            if (cards) return accountOptions;
            return direction === 'OUT' ? accountOptions : bankOptions;
        }
        if (field === 'creditAccountId') return direction === 'OUT' ? bankOptions : accountOptions;
        if (field === 'vendorId') return vendorOptions;
        return [{ value: '', label: 'No tax' }, ...taxOptions];
    };

    const disabledReason = (field: BulkField, noun: string) => {
        if (!cards) {
            if (
                (field === 'debitAccountId' || field === 'creditAccountId') &&
                direction === 'MIXED'
            ) {
                return MIXED_TYPES;
            }
            if (field === 'taxId' && direction !== 'OUT') return TAX_OUT_ONLY;
        }
        if (isMixed(field))
            return `Multiple ${noun} selected. Deselect rows first to apply to all.`;
        return null;
    };

    const apply = (field: BulkField) => {
        if (choice === undefined) return;
        onApply(field, choice || null);
        setOpenField(null);
        setChoice(undefined);
    };

    return (
        <Flex wrap="wrap" align="center" gap={8}>
            <Text className="text-textBody">{selectedCount} selected · apply to all:</Text>
            {FIELDS[variant].map(({ field, label, noun }) => {
                const reason = disabledReason(field, noun);
                const button = (
                    <Button disabled={Boolean(reason)} icon={<DownOutlined />} iconPosition="end">
                        {label}
                    </Button>
                );
                if (reason) {
                    return (
                        <Tooltip key={field} title={reason}>
                            <span>{button}</span>
                        </Tooltip>
                    );
                }
                return (
                    <Popover
                        key={field}
                        trigger="click"
                        open={openField === field}
                        onOpenChange={open => {
                            setOpenField(open ? field : null);
                            setChoice(undefined);
                        }}
                        content={
                            <Flex vertical gap={8} className="w-72">
                                <Select
                                    showSearch
                                    optionFilterProp="label"
                                    placeholder={`Pick a ${label.toLowerCase()}`}
                                    options={optionsFor(field)}
                                    value={choice}
                                    onChange={setChoice}
                                    popupMatchSelectWidth={false}
                                />
                                <Button
                                    type="primary"
                                    danger
                                    disabled={choice === undefined}
                                    onClick={() => apply(field)}
                                >
                                    Apply to {selectedCount} row{selectedCount === 1 ? '' : 's'}
                                </Button>
                            </Flex>
                        }
                    >
                        {button}
                    </Popover>
                );
            })}
            <Button type="link" danger className="px-2" onClick={onClear}>
                Clear
            </Button>
        </Flex>
    );
};

export default BulkApplyBar;
