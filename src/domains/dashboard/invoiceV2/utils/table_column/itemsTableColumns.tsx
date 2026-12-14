import { useEffect, useState } from 'react';

import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { AutoComplete, Button, Checkbox, Divider, Flex, Form, Spin, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { getIn, useFormikContext } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import {
    FreightAmountCell,
    FreightFixedCell,
    FreightRcmCell,
    FreightRemoveButton,
    FreightTotalCell,
} from '../../components/createInvoice/FreightCells';
import {
    FREIGHT_GST_OPTIONS,
    GST_MODE_OPTIONS,
    GST_OPTIONS,
    GST_OPTIONS_INTERNATIONAL,
    UNIT_OPTIONS,
} from '../../constants/createInvoice';
import { CatalogItemApiData } from '../../types/catalog';
import { CreateInvoiceFormValues, ItemValues } from '../../types/createInvoice';
import { formatAmount } from '../helperFunctions';
import { computeNetAmount } from '../invoiceCalculations';

// A line item from the linked invoice that still has creditable quantity remaining,
// used to restrict/lock the items table when it's rendered in credit note mode.
export type CreditNoteAvailableProduct = {
    itemId: string;
    name: string;
    hsn: string;
    unit: string;
    unitPrice: string;
    discount: string;
    taxRate: string;
    taxMode: 'Exclusive' | 'Inclusive';
    productId?: string;
    availableQuantity: number;
    // Billed under reverse charge on the invoice — credited the same way.
    reverseCharge?: boolean;
};

const NetAmountCell = ({ index }: { index: number }) => {
    const { values, setFieldValue } = useFormikContext<CreateInvoiceFormValues>();
    const item = values.items[index];
    // A reverse-charge line totals to its taxable value — the recipient pays its GST.
    const isRcmLine = !!values.invoice.isReverseCharge && !!item.reverseCharge;
    const net = computeNetAmount(item, !!values.invoice.isReverseCharge);
    const netStr = net > 0 ? net.toFixed(2) : '';

    useEffect(() => {
        // Also depends on the currently-stored netAmount (not just the inputs that produce it) —
        // if something external (e.g. a Formik reinitialize) resets it without those inputs
        // changing, this still notices the mismatch and corrects it.
        if (item.netAmount !== netStr) {
            setFieldValue(`items[${index}].netAmount`, netStr);
        }
    }, [
        item.quantity,
        item.unitPrice,
        item.discount,
        item.taxRate,
        item.taxMode,
        item.netAmount,
        netStr,
        setFieldValue,
        index,
    ]);

    return (
        <Flex vertical gap={2}>
            <TextInput
                name={`items[${index}].netAmount`}
                placeholder="0.00"
                type="text"
                isDisabled
            />
            {isRcmLine && (
                <Typography.Text type="secondary" className="text-xs">
                    GST {parseFloat(item.taxRate) || 0}% · RCM
                </Typography.Text>
            )}
        </Flex>
    );
};

// RCM tick for one line. Reverse-charge lines are always GST-exclusive (no GST is collected).
const RcmCell = ({ index, isDisabled }: { index: number; isDisabled: boolean }) => {
    const { values, setFieldValue } = useFormikContext<CreateInvoiceFormValues>();
    const checked = !!values.items[index]?.reverseCharge;
    return (
        <Checkbox
            id={`items[${index}].reverseCharge`}
            aria-label={`Reverse charge for item ${index + 1}`}
            checked={checked}
            disabled={isDisabled}
            onChange={e => {
                setFieldValue(`items[${index}].reverseCharge`, e.target.checked);
                if (e.target.checked) setFieldValue(`items[${index}].taxMode`, 'Exclusive');
            }}
        />
    );
};

const QuantityCell = ({ index, max }: { index: number; max?: number }) => {
    const { values, setFieldValue } = useFormikContext<CreateInvoiceFormValues>();
    const quantity = values.items[index]?.quantity ?? '';

    useEffect(() => {
        if (max == null) return;
        const num = parseFloat(String(quantity));
        if (Number.isFinite(num) && num > max) {
            setFieldValue(`items[${index}].quantity`, String(max));
        }
    }, [max, quantity, setFieldValue, index]);

    return (
        <TextInput
            name={`items[${index}].quantity`}
            placeholder="Qty"
            type="text"
            // Decimals are allowed for every unit; the 2-decimal limit is enforced by the
            // schema so extra digits show an error instead of being silently cut off.
            allowDecimalsOnly
            maxLength={10}
        />
    );
};

const UnitCell = ({ index, isDisabled }: { index: number; isDisabled: boolean }) => {
    const { setFieldValue } = useFormikContext<CreateInvoiceFormValues>();
    const [open, setOpen] = useState(false);

    return (
        <SelectInput
            name={`items[${index}].unit`}
            placeholder="Unit"
            options={UNIT_OPTIONS}
            isDisabled={isDisabled}
            mode="tags"
            open={open}
            onDropdownVisibleChange={setOpen}
            handleChange={value => {
                // "tags" is AntD's only free-text-entry Select mode, so it always yields an
                // array — Unit is a single value, so keep just the last one picked/typed
                // instead of letting the field turn into a multi-select.
                const picked = Array.isArray(value) ? value : [value];
                setFieldValue(`items[${index}].unit`, picked[picked.length - 1] ?? '');
                // Tags mode keeps the dropdown open after a pick (it's built for
                // multi-select) — close it here since this field only ever holds one value.
                setOpen(false);
            }}
        />
    );
};

interface TitleCellProps {
    index: number;
    catalogItems: CatalogItemApiData[];
    catalogLoading: boolean;
    setSearchText: (text: string) => void;
    onAddNewItem: (index: number) => void;
    creditNoteAvailableProducts?: CreditNoteAvailableProduct[];
}

const TitleCell = ({
    index,
    catalogItems,
    catalogLoading,
    setSearchText,
    onAddNewItem,
    creditNoteAvailableProducts,
}: TitleCellProps) => {
    const { values, setFieldValue, setFieldTouched, errors, touched } =
        useFormikContext<CreateInvoiceFormValues>();
    const item = values.items[index];
    const isCreditNoteMode = !!creditNoteAvailableProducts;
    // Title is required — show its validation message on the cell itself (it used to be
    // swallowed, so "Generate Invoice" silently did nothing).
    const fieldName = `items[${index}].name`;
    const titleError =
        getIn(touched, fieldName) && getIn(errors, fieldName)
            ? (getIn(errors, fieldName) as string)
            : undefined;

    const usedItemIds = new Set(
        values.items
            .filter((_, i) => i !== index)
            .map(it => it.itemId)
            .filter(Boolean)
    );
    const selectableProducts = isCreditNoteMode
        ? (creditNoteAvailableProducts as CreditNoteAvailableProduct[]).filter(
              p => p.itemId === item?.itemId || !usedItemIds.has(p.itemId)
          )
        : [];

    const autoOptions = isCreditNoteMode
        ? selectableProducts.map(p => ({
              key: p.itemId,
              value: p.name,
              label: (
                  <div className="flex justify-between items-center gap-2">
                      <span>{p.name}</span>
                      <span className="text-gray-400 text-xs shrink-0">
                          {p.availableQuantity} available
                      </span>
                  </div>
              ),
          }))
        : catalogItems.map(c => ({
              key: String(c.id),
              value: c.name,
              label: (
                  <div className="flex justify-between items-center gap-2">
                      <span>{c.name}</span>
                      <span className="text-gray-400 text-xs shrink-0">
                          {formatAmount(Number(c.unitPrice) || 0)}
                      </span>
                  </div>
              ),
          }));

    const handleSelectCreditNoteItem = (name: string) => {
        const product = selectableProducts.find(p => p.name === name);
        if (!product) return;
        setFieldValue(`items[${index}]`, {
            reverseCharge: !!product.reverseCharge,
            name: product.name,
            hsn: product.hsn,
            quantity: String(product.availableQuantity),
            unit: product.unit,
            unitPrice: product.unitPrice,
            discount: product.discount,
            taxRate: product.taxRate,
            taxMode: product.taxMode,
            netAmount: '',
            productId: product.productId,
            itemId: product.itemId,
        });
    };

    const handleSelect = (name: string) => {
        const cat = catalogItems.find(c => c.name === name);
        if (cat) {
            // Catalog prices are always in INR — convert to the invoice's currency using
            // the exchange rate, same as a catalog pick on Peko-AE.
            const currency = values.invoice?.currency;
            const exchangeRate = Number(values.invoice?.exchangeRate);
            const isForeignCurrency = !!currency && currency !== 'INR';
            const price =
                isForeignCurrency && exchangeRate > 0
                    ? String(Number(cat.unitPrice) / exchangeRate)
                    : cat.unitPrice;

            setFieldValue(`items[${index}].unitPrice`, price);
            // International invoices have no GST — leave the row's Export/Exempted tax
            // rate as-is instead of letting the catalog's domestic GST% overwrite it.
            if (values.invoice?.type !== 'INTERNATIONAL') {
                setFieldValue(`items[${index}].taxRate`, cat.gstPercent ?? '0');
            }
            setFieldValue(`items[${index}].hsn`, cat.hsnCode ?? '');
            setFieldValue(`items[${index}].productId`, String(cat.id));
        }
    };

    const handleChange = (val: string) => {
        setFieldValue(`items[${index}].name`, val);
        // Clear productId so this row is treated as manually entered
        setFieldValue(`items[${index}].productId`, undefined);
    };

    const dropdownRender = (menu: React.ReactElement) => (
        <>
            {menu}
            <Divider style={{ margin: '4px 0' }} />
            <Button
                type="text"
                danger
                block
                icon={<PlusOutlined />}
                onMouseDown={e => e.preventDefault()}
                onClick={() => onAddNewItem(index)}
                style={{ justifyContent: 'center' }}
            >
                Add new item
            </Button>
        </>
    );

    return (
        <Form.Item className="m-0" validateStatus={titleError ? 'error' : ''} help={titleError}>
            <AutoComplete
                // id = field name so the form's auto-focus can find and scroll to this cell.
                id={fieldName}
                status={titleError ? 'error' : undefined}
                onBlur={() => setFieldTouched(fieldName, true)}
                value={item?.name || ''}
                placeholder={
                    isCreditNoteMode
                        ? 'Select an item from the original invoice...'
                        : 'Search or enter item name...'
                }
                options={autoOptions}
                notFoundContent={catalogLoading ? <Spin size="small" /> : undefined}
                onChange={isCreditNoteMode ? () => {} : handleChange}
                onSelect={isCreditNoteMode ? handleSelectCreditNoteItem : handleSelect}
                onSearch={isCreditNoteMode ? undefined : setSearchText}
                dropdownRender={isCreditNoteMode ? undefined : dropdownRender}
                allowClear={!isCreditNoteMode}
                onClear={
                    isCreditNoteMode
                        ? undefined
                        : () => {
                              setFieldValue(`items[${index}].name`, '');
                              setFieldValue(`items[${index}].hsn`, '');
                              setFieldValue(`items[${index}].unitPrice`, '');
                              setFieldValue(`items[${index}].taxRate`, '0');
                              setFieldValue(`items[${index}].productId`, undefined);
                          }
                }
                style={{ width: '100%' }}
            />
        </Form.Item>
    );
};

export type CatalogColumnProps = {
    catalogItems: CatalogItemApiData[];
    catalogLoading: boolean;
    setSearchText: (text: string) => void;
    onAddNewItem: (index: number) => void;
};

const topCell = () => ({ style: { verticalAlign: 'top' as const } });

// A table row: an item, or the freight line (always last, `isFreightRow`).
export type ItemsTableRow = ItemValues & { key: number | string; isFreightRow?: boolean };

export const getItemsTableColumns = (
    remove: (index: number) => void,
    rowCount: number,
    catalogProps: CatalogColumnProps,
    creditNoteAvailableProducts?: CreditNoteAvailableProduct[],
    invoiceType?: 'DOMESTIC' | 'INTERNATIONAL',
    currency?: string,
    // Invoice is under reverse charge: show the per-line RCM column.
    reverseChargeOn = false,
    // Credit note: freight still creditable on the invoice (caps the freight amount).
    creditNoteFreightMax?: number
): ColumnsType<ItemsTableRow> => {
    const isCreditNoteMode = !!creditNoteAvailableProducts;
    // Domestic + foreign currency also needs Export/Exempted options.
    const isForeignCurrency = !!currency && currency !== 'INR';
    let taxRateOptions = GST_OPTIONS;
    if (invoiceType === 'INTERNATIONAL') {
        taxRateOptions = GST_OPTIONS_INTERNATIONAL;
    } else if (isForeignCurrency) {
        taxRateOptions = [...GST_OPTIONS, ...GST_OPTIONS_INTERNATIONAL];
    }
    const currencyLabel = currency && currency !== 'INR' ? currency : '₹';

    return [
        {
            title: 'Title',
            minWidth: 200,
            onCell: topCell,
            render: (_, record, index) =>
                record.isFreightRow ? (
                    <TextInput
                        name="freight.description"
                        placeholder="Freight and delivery"
                        type="text"
                        maxLength={100}
                        isDisabled={isCreditNoteMode}
                    />
                ) : (
                    <TitleCell
                        index={index}
                        {...catalogProps}
                        creditNoteAvailableProducts={creditNoteAvailableProducts}
                    />
                ),
        },
        {
            title: 'HSN/SAC',
            width: 110,
            onCell: topCell,
            render: (_, record, index) => (
                <TextInput
                    name={record.isFreightRow ? 'freight.sac' : `items[${index}].hsn`}
                    placeholder={record.isFreightRow ? 'SAC' : 'HSN/SAC'}
                    type="text"
                    allowNumbersOnly
                    maxLength={8}
                    isDisabled={isCreditNoteMode}
                />
            ),
        },
        {
            title: 'Quantity',
            width: 100,
            onCell: topCell,
            render: (_, record, index) =>
                record.isFreightRow ? (
                    <FreightFixedCell value="1" label="Freight quantity" />
                ) : (
                    <QuantityCell
                        index={index}
                        max={
                            isCreditNoteMode
                                ? creditNoteAvailableProducts?.find(p => p.itemId === record.itemId)
                                      ?.availableQuantity
                                : undefined
                        }
                    />
                ),
        },
        {
            title: 'Unit',
            width: 100,
            onCell: topCell,
            render: (_, record, index) =>
                record.isFreightRow ? (
                    <FreightFixedCell value="OTH" label="Freight unit" />
                ) : (
                    <UnitCell index={index} isDisabled={isCreditNoteMode} />
                ),
        },
        {
            title: `Unit Price (${currencyLabel})`,
            width: 120,
            onCell: topCell,
            render: (_, record, index) =>
                record.isFreightRow ? (
                    <FreightAmountCell creditNoteMaxAmount={creditNoteFreightMax} />
                ) : (
                    <TextInput
                        name={`items[${index}].unitPrice`}
                        placeholder="Price"
                        type="text"
                        allowDecimalsOnly
                        maxLength={10}
                        isDisabled={isCreditNoteMode}
                    />
                ),
        },
        {
            title: 'Discount (%)',
            width: 70,
            onCell: topCell,
            render: (_, record, index) =>
                record.isFreightRow ? (
                    <FreightFixedCell value="0" label="Freight discount" />
                ) : (
                    <TextInput
                        name={`items[${index}].discount`}
                        placeholder="0"
                        type="text"
                        allowTwoDecimalsOnly
                        maxLength={5}
                        isDisabled={isCreditNoteMode}
                    />
                ),
        },
        {
            title: 'Tax Rate (%)',
            width: 80,
            onCell: topCell,
            render: (_, record, index) => (
                <SelectInput
                    name={record.isFreightRow ? 'freight.taxRate' : `items[${index}].taxRate`}
                    placeholder="GST"
                    // Freight: 0 / 5 / 18 / 40% only.
                    options={record.isFreightRow ? FREIGHT_GST_OPTIONS : taxRateOptions}
                    isDisabled={isCreditNoteMode}
                />
            ),
        },
        {
            title: 'Tax Type',
            width: 120,
            onCell: topCell,
            render: (_, record, index) =>
                record.isFreightRow ? (
                    <FreightFixedCell value="Exclusive" label="Freight tax type" />
                ) : (
                    <SelectInput
                        name={`items[${index}].taxMode`}
                        placeholder="Tax Type"
                        options={GST_MODE_OPTIONS}
                        // RCM lines stay Exclusive — no GST is collected on them.
                        isDisabled={isCreditNoteMode || (reverseChargeOn && !!record.reverseCharge)}
                    />
                ),
        },
        ...(reverseChargeOn
            ? [
                  {
                      title: 'RCM',
                      width: 60,
                      onCell: topCell,
                      render: (_: unknown, record: ItemsTableRow, index: number) =>
                          // A credit note credits each line the way the invoice billed it.
                          record.isFreightRow ? (
                              <FreightRcmCell isDisabled={isCreditNoteMode} />
                          ) : (
                              <RcmCell index={index} isDisabled={isCreditNoteMode} />
                          ),
                  },
              ]
            : []),
        {
            // Pinned right (with the delete column) so the line total and the remove action
            // stay visible when the grid has to scroll on narrower screens.
            // The line total includes GST — say so, instead of the misleading "Net Amount".
            title: `Total incl. GST (${currencyLabel})`,
            width: 160,
            fixed: 'right',
            onCell: topCell,
            render: (_, record, index) =>
                record.isFreightRow ? (
                    <FreightTotalCell creditNoteMaxAmount={creditNoteFreightMax} />
                ) : (
                    <NetAmountCell index={index} />
                ),
        },
        {
            title: '',
            width: 44,
            fixed: 'right',
            onCell: topCell,
            render: (_, record, index) => {
                if (record.isFreightRow) return <FreightRemoveButton />;
                const canDelete = isCreditNoteMode || rowCount > 1;
                return (
                    <button
                        type="button"
                        aria-label={`Remove item ${index + 1}`}
                        disabled={!canDelete}
                        onClick={canDelete ? () => remove(index) : undefined}
                        className={`border-0 bg-transparent p-0 flex items-center ${
                            canDelete
                                ? 'text-ctaColor cursor-pointer'
                                : 'text-gray-300 cursor-not-allowed'
                        }`}
                    >
                        <DeleteOutlined aria-hidden className="text-sm" />
                    </button>
                );
            },
        },
    ];
};
