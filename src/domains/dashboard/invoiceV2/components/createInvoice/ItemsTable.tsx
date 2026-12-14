import React, { useEffect, useRef } from 'react';

import { PlusOutlined } from '@ant-design/icons';
import { Button, Flex, Table, Typography } from 'antd';
import { FieldArray, useFormikContext } from 'formik';

import { DEFAULT_FREIGHT } from '../../constants/createInvoice';
import { useInvoiceCatalogSearch } from '../../hooks/createInvoice/useInvoiceCatalogSearch';
import { FreightValues, ItemValues } from '../../types/createInvoice';
import { freightAsItem } from '../../utils/invoiceCalculations';
import {
    CreditNoteAvailableProduct,
    getItemsTableColumns,
    ItemsTableRow,
} from '../../utils/table_column/itemsTableColumns';
import CatalogFormModal from '../catalog/CatalogFormModal';

const BASE_ITEM: Omit<ItemValues, 'taxRate'> = {
    name: '',
    hsn: '',
    quantity: '',
    unit: '',
    unitPrice: '',
    discount: '0',
    taxMode: 'Exclusive',
    netAmount: '',
};

const BLANK_CREDIT_NOTE_ITEM: ItemValues = {
    name: '',
    hsn: '',
    quantity: '',
    unit: '',
    unitPrice: '',
    discount: '0',
    taxRate: '0',
    taxMode: 'Exclusive',
    netAmount: '',
};

interface ItemsTableProps {
    defaultTaxRate?: string;
    creditNoteAvailableProducts?: CreditNoteAvailableProduct[];
    // Credit note: the invoice's freight with the amount still creditable (null = none left).
    creditNoteFreight?: FreightValues | null;
}

const ItemsTable = ({
    defaultTaxRate = '0',
    creditNoteAvailableProducts,
    creditNoteFreight,
}: ItemsTableProps) => {
    const { values, setFieldValue } = useFormikContext<any>();
    const isCreditNoteMode = !!creditNoteAvailableProducts;
    const reverseChargeOn = !!values.invoice?.isReverseCharge;
    // Freight is a GST line — not on international invoices. A credit note can only credit
    // freight the invoice billed.
    const canAddFreight =
        !values.freight &&
        values.invoice?.type !== 'INTERNATIONAL' &&
        (!isCreditNoteMode || !!creditNoteFreight);
    // Switching to an international invoice drops the freight line (it carries GST).
    const isInternational = values.invoice?.type === 'INTERNATIONAL';
    useEffect(() => {
        if (isInternational && values.freight) setFieldValue('freight', null);
    }, [isInternational, values.freight, setFieldValue]);
    const handleAddFreight = () =>
        setFieldValue(
            'freight',
            isCreditNoteMode && creditNoteFreight
                ? { ...creditNoteFreight }
                : { ...DEFAULT_FREIGHT }
        );

    const usedItemIds = new Set(
        (values.items as ItemValues[]).map(it => it.itemId).filter(Boolean)
    );
    const canAddMoreCreditNoteItems = isCreditNoteMode
        ? (creditNoteAvailableProducts as CreditNoteAvailableProduct[]).some(
              p => !usedItemIds.has(p.itemId)
          )
        : true;

    const {
        catalogItems,
        isLoading,
        setSearchText,
        isModalOpen,
        isSubmitting,
        catalogFormik,
        handleOpenAddModal,
        handleClose,
        handleModalSubmit,
    } = useInvoiceCatalogSearch();

    // Catalog prices are always in INR — whenever currency or the exchange rate
    // changes, re-derive every catalog-linked item's price, same as Peko-AE.
    const currency = values.invoice?.currency;
    const exchangeRate = values.invoice?.exchangeRate;
    const prevCurrencyRateRef = useRef({ currency, exchangeRate });

    useEffect(() => {
        const prev = prevCurrencyRateRef.current;
        const changed = prev.currency !== currency || prev.exchangeRate !== exchangeRate;
        prevCurrencyRateRef.current = { currency, exchangeRate };

        if (isCreditNoteMode || !changed || !catalogItems.length) return;

        const isForeignCurrency = !!currency && currency !== 'INR';
        const rate = Number(exchangeRate);

        (values.items as ItemValues[]).forEach((item, index) => {
            if (!item.productId) return;
            const catalogItem = catalogItems.find(c => String(c.id) === item.productId);
            if (!catalogItem) return;

            const newPrice =
                isForeignCurrency && rate > 0
                    ? String(Number(catalogItem.unitPrice) / rate)
                    : catalogItem.unitPrice;

            if (item.unitPrice !== newPrice) {
                setFieldValue(`items[${index}].unitPrice`, newPrice);
            }
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currency, exchangeRate, catalogItems, isCreditNoteMode]);

    return (
        <>
            <FieldArray name="items">
                {({ push, remove }) => (
                    <Flex vertical gap={20}>
                        <Flex justify="space-between" align="center" gap={12} wrap>
                            <Typography.Text className="text-xl font-medium">Items</Typography.Text>
                            <Flex gap={12} wrap className="w-full sm:w-auto">
                                {canAddFreight && (
                                    <Button
                                        onClick={handleAddFreight}
                                        className="h-9 w-full sm:w-auto px-4 rounded-lg font-medium"
                                        icon={<PlusOutlined />}
                                    >
                                        Add Freight
                                    </Button>
                                )}
                                <Button
                                    onClick={() =>
                                        push(
                                            isCreditNoteMode
                                                ? { ...BLANK_CREDIT_NOTE_ITEM }
                                                : {
                                                      ...BASE_ITEM,
                                                      taxRate:
                                                          values.invoice?.type === 'INTERNATIONAL'
                                                              ? 'EXPORT_0'
                                                              : defaultTaxRate,
                                                      itemId: crypto.randomUUID(),
                                                      // New lines follow the reverse-charge switch.
                                                      reverseCharge: reverseChargeOn,
                                                  }
                                        )
                                    }
                                    disabled={isCreditNoteMode && !canAddMoreCreditNoteItems}
                                    className="h-9 w-full sm:w-auto px-4 rounded-lg border border-[#cbd5e1] text-[#475569] font-medium"
                                    icon={<PlusOutlined />}
                                >
                                    Add Item
                                </Button>
                            </Flex>
                        </Flex>

                        <Flex className="items-table-scroll overflow-x-auto rounded-2xl border border-[#cbd5e1] shadow-sm">
                            <Table
                                dataSource={[
                                    ...values.items.map(
                                        (item: ItemValues, index: number): ItemsTableRow => ({
                                            ...item,
                                            key: index,
                                        })
                                    ),
                                    // The freight line sits under the items, as the last row.
                                    ...(values.freight
                                        ? [
                                              {
                                                  ...freightAsItem(values.freight),
                                                  key: 'freight',
                                                  isFreightRow: true,
                                              },
                                          ]
                                        : []),
                                ]}
                                columns={getItemsTableColumns(
                                    remove,
                                    values.items.length,
                                    {
                                        catalogItems,
                                        catalogLoading: isLoading,
                                        setSearchText,
                                        onAddNewItem: handleOpenAddModal,
                                    },
                                    creditNoteAvailableProducts,
                                    values.invoice?.type,
                                    values.invoice?.currency,
                                    reverseChargeOn,
                                    isCreditNoteMode && creditNoteFreight
                                        ? Number(creditNoteFreight.amount) || 0
                                        : undefined
                                )}
                                pagination={false}
                                size="small"
                                scroll={{ x: 'max-content' }}
                                className="w-full [&_.ant-form-item]:mb-0 [&_.ant-form-item]:w-full [&_.ant-form-item-control-input]:w-full [&_.ant-table-cell]:py-3 [&_.ant-table-thead_th:before]:!hidden"
                                components={{
                                    header: {
                                        cell: ({
                                            className,
                                            ...props
                                        }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
                                            <th
                                                {...props}
                                                className={`${className ?? ''} !bg-black !text-white font-semibold text-sm !py-5 !ps-5 !border-r-0 !whitespace-nowrap`}
                                            />
                                        ),
                                    },
                                }}
                            />
                        </Flex>

                        {values.freight && (
                            <Typography.Text type="secondary" className="text-xs -mt-3">
                                If freight is part of the same supply as your goods, use the
                                goods&apos; GST rate.
                            </Typography.Text>
                        )}
                    </Flex>
                )}
            </FieldArray>

            <CatalogFormModal
                open={isModalOpen}
                onClose={handleClose}
                onSubmit={handleModalSubmit}
                isSubmitting={isSubmitting}
                editingItem={null}
                formik={catalogFormik}
            />
        </>
    );
};

export default ItemsTable;
