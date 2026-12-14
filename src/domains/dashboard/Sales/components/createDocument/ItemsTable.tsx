import React, { useEffect, useRef } from 'react';

import { PlusOutlined } from '@ant-design/icons';
import { Button, Flex, Table, Typography } from 'antd';
import { FieldArray, useFormikContext } from 'formik';

import CatalogFormModal from './CatalogFormModal';
import { DEFAULT_FREIGHT } from '../../constants/createDocument';
import { useCatalogSearch } from '../../hooks/useCatalogSearch';
import { CreateDocumentFormValues, ItemValues } from '../../types/createDocument';
import { freightAsItem } from '../../utils/documentCalculations';
import { getItemsTableColumns, ItemsTableRow } from '../../utils/table_column/itemsTableColumns';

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

interface ItemsTableProps {
    defaultTaxRate?: string;
}

const ItemsTable = ({ defaultTaxRate = '0' }: ItemsTableProps) => {
    const { values, setFieldValue } = useFormikContext<CreateDocumentFormValues>();
    const reverseChargeOn = !!values.document.isReverseCharge;
    // Freight is a GST line — not on international documents; switching to international
    // drops it.
    const isInternational = values.document.type === 'INTERNATIONAL';
    const canAddFreight = !values.freight && !isInternational;
    useEffect(() => {
        if (isInternational && values.freight) setFieldValue('freight', null);
    }, [isInternational, values.freight, setFieldValue]);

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
    } = useCatalogSearch();

    // Catalog prices are always in INR — whenever currency or the exchange rate
    // changes, re-derive every catalog-linked item's price (same as Invoicing).
    const { currency, exchangeRate } = values.document;
    const prevCurrencyRateRef = useRef({ currency, exchangeRate });

    useEffect(() => {
        const prev = prevCurrencyRateRef.current;
        const changed = prev.currency !== currency || prev.exchangeRate !== exchangeRate;
        prevCurrencyRateRef.current = { currency, exchangeRate };

        if (!changed || !catalogItems.length) return;

        const isForeignCurrency = !!currency && currency !== 'INR';
        const rate = Number(exchangeRate);

        values.items.forEach((item, index) => {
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
        // Only reacts to currency / rate changes; items are read, not a trigger.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currency, exchangeRate, catalogItems]);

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
                                        onClick={() =>
                                            setFieldValue('freight', { ...DEFAULT_FREIGHT })
                                        }
                                        className="h-9 w-full sm:w-auto px-4 rounded-lg font-medium"
                                        icon={<PlusOutlined />}
                                    >
                                        Add Freight
                                    </Button>
                                )}
                                <Button
                                    onClick={() =>
                                        push({
                                            ...BASE_ITEM,
                                            taxRate: isInternational ? 'EXPORT_0' : defaultTaxRate,
                                            itemId: crypto.randomUUID(),
                                            // New lines follow the reverse-charge switch.
                                            reverseCharge: reverseChargeOn,
                                        })
                                    }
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
                                        (item, index): ItemsTableRow => ({ ...item, key: index })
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
                                    values.document.type,
                                    values.document.currency,
                                    reverseChargeOn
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
