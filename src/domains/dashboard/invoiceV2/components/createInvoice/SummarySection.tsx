import { useEffect } from 'react';

import { Alert, Flex, Switch, Typography } from 'antd';
import { useFormikContext } from 'formik';

import TextInput from '@components/atomic/inputs/TextInput';

import SummaryRow from './SummaryRow';
import { CreateInvoiceFormValues, ItemValues } from '../../types/createInvoice';
import { isInterStateSupply } from '../../utils/gstStateCodes';
import { formatCurrencyAmount } from '../../utils/helperFunctions';
import {
    calcAmountDue,
    calcCgst,
    calcDiscount,
    calcReverseChargeCgst,
    calcReverseChargeSgst,
    calcReverseChargeTax,
    calcSgst,
    calcShippingBreakup,
    calcSubtotal,
    calcTax,
    calcTaxableValue,
    calcTotal,
    formatShippingTaxNote,
} from '../../utils/invoiceCalculations';

interface SummarySectionProps {
    businessState: string;
    isCreditNoteMode?: boolean;
    isQuotationMode?: boolean;
    // Credit note: the linked invoice's lines — credited shipping is taxed across these.
    shippingBasisItems?: Pick<ItemValues, 'taxRate' | 'taxMode'>[];
    // The old Shipping field: only for documents that already have shipping (new ones use the
    // freight line instead).
    showShipping?: boolean;
    // Credit note: what is still due on the linked invoice. Credit beyond it is owed back to the
    // customer, and the form says so before saving.
    creditNoteStillDue?: number;
}

const SummarySection = ({
    businessState,
    isCreditNoteMode,
    isQuotationMode,
    shippingBasisItems,
    showShipping = false,
    creditNoteStillDue,
}: SummarySectionProps) => {
    const { values, setFieldValue } = useFormikContext<CreateInvoiceFormValues>();

    const isInternational = values.invoice.type === 'INTERNATIONAL';
    const isShippingTaxable = !isInternational && !!values.additional.isShippingTaxable;
    const { shippingCost } = values.additional;
    const { freight } = values;
    // Reverse charge: RCM lines' GST is shown below the charged tax, never added to the total.
    const isReverseCharge = !isInternational && !!values.invoice.isReverseCharge;
    const shippingOptions = {
        taxable: isShippingTaxable,
        basisItems: shippingBasisItems,
        freight: freight ?? null,
        reverseCharge: isReverseCharge,
    };

    const subtotal = calcSubtotal(values.items);
    const discount = calcDiscount(values.items);
    const taxableValue = calcTaxableValue(values.items, shippingCost, shippingOptions);
    const tax = calcTax(values.items, shippingCost, shippingOptions);
    const cgst = calcCgst(values.items, shippingCost, shippingOptions);
    const sgst = calcSgst(values.items, shippingCost, shippingOptions);
    const total = calcTotal(values.items, shippingCost, shippingOptions);
    const reverseChargeTax = isReverseCharge
        ? calcReverseChargeTax(values.items, shippingCost, shippingOptions)
        : '0.00';
    const reverseChargeCgst = calcReverseChargeCgst(values.items, shippingCost, shippingOptions);
    const reverseChargeSgst = calcReverseChargeSgst(values.items, shippingCost, shippingOptions);
    const hasReverseChargeTax = Number(reverseChargeTax) > 0;
    const amountDue = calcAmountDue(total, values.additional.amountPaid);
    const isCashSale = !!values.invoice.isCashSale;

    // Tax on shipping is a GST choice — it can't apply once the invoice is international.
    useEffect(() => {
        if (isInternational && values.additional.isShippingTaxable) {
            setFieldValue('additional.isShippingTaxable', false);
        }
    }, [isInternational, values.additional.isShippingTaxable, setFieldValue]);

    let shippingHint = '';
    if (isShippingTaxable) {
        shippingHint = formatShippingTaxNote(
            calcShippingBreakup(values.items, shippingCost, shippingOptions),
            shippingCost
        );
    } else if (!isInternational && Number(shippingCost) > 0) {
        shippingHint = 'Not taxed — added to total after GST';
    }

    // Cash sale is treated as paid in full — keep Amount Paid locked to the running total.
    useEffect(() => {
        if (isCashSale) {
            setFieldValue('additional.amountPaid', total);
        }
    }, [isCashSale, total, setFieldValue]);

    // Same rule as the saved taxType: Place of Supply decides (quotations don't carry one).
    const isInterState =
        !isInternational &&
        isInterStateSupply(
            businessState,
            isQuotationMode ? null : values.invoice.placeOfSupply,
            values.buyer.state
        );

    const currency = values.invoice.currency || 'INR';
    const reverseChargeNote = (
        <Typography.Text type="secondary" className="text-xs">
            Paid by the recipient under reverse charge. Not added to the total.
        </Typography.Text>
    );

    return (
        <Flex vertical className="w-full xl:max-w-[420px] px-0 sm:px-3 bg-white">
            <SummaryRow label="Subtotal" amount={subtotal} currency={currency} />

            <SummaryRow label="Discount" amount={discount} currency={currency} />

            {freight && (
                <SummaryRow
                    label="Freight"
                    amount={String(Number(freight.amount) || 0)}
                    currency={currency}
                />
            )}

            {showShipping && (
                <SummaryRow
                    label="Shipping Cost"
                    extra={
                        (!isInternational && !isCreditNoteMode) || shippingHint ? (
                            <Flex vertical gap={4}>
                                {!isInternational && !isCreditNoteMode && (
                                    <Flex align="center" gap={8}>
                                        <Switch
                                            id="additional.isShippingTaxable"
                                            size="small"
                                            checked={isShippingTaxable}
                                            onChange={checked =>
                                                setFieldValue(
                                                    'additional.isShippingTaxable',
                                                    checked
                                                )
                                            }
                                        />
                                        <Typography.Text className="text-xs">
                                            Tax on shipping
                                        </Typography.Text>
                                    </Flex>
                                )}
                                {shippingHint && (
                                    <Typography.Text type="secondary" className="text-xs">
                                        {shippingHint}
                                    </Typography.Text>
                                )}
                            </Flex>
                        ) : undefined
                    }
                >
                    <TextInput
                        name="additional.shippingCost"
                        placeholder="Enter Amount"
                        type="text"
                        size="middle"
                        formItemClass="m-0"
                        allowNumbersOnly
                        maxLength={10}
                    />
                </SummaryRow>
            )}

            <SummaryRow label="Taxable Value" amount={taxableValue} currency={currency} />

            {!isInternational && isInterState && (
                <SummaryRow label="IGST" amount={tax} currency={currency} />
            )}
            {!isInternational && !isInterState && (
                <>
                    <SummaryRow label="CGST" amount={cgst} currency={currency} />
                    <SummaryRow label="SGST" amount={sgst} currency={currency} />
                </>
            )}

            {hasReverseChargeTax && isInterState && (
                <SummaryRow
                    label="IGST payable by recipient (RCM)"
                    amount={reverseChargeTax}
                    currency={currency}
                    extra={reverseChargeNote}
                />
            )}
            {hasReverseChargeTax && !isInterState && (
                <>
                    <SummaryRow
                        label="CGST payable by recipient (RCM)"
                        amount={reverseChargeCgst}
                        currency={currency}
                    />
                    <SummaryRow
                        label="SGST payable by recipient (RCM)"
                        amount={reverseChargeSgst}
                        currency={currency}
                        extra={reverseChargeNote}
                    />
                </>
            )}

            <SummaryRow label="Total Amount" amount={total} currency={currency} />

            {!isCreditNoteMode && (
                <SummaryRow label="Amount Paid">
                    <TextInput
                        name="additional.amountPaid"
                        placeholder="Enter Amount"
                        type="text"
                        formItemClass="m-0"
                        allowTwoDecimalsOnly
                        isDisabled={isCashSale}
                    />
                </SummaryRow>
            )}

            <SummaryRow label="Amount Due" amount={amountDue} currency={currency} />

            {isCreditNoteMode &&
                creditNoteStillDue !== undefined &&
                Number(total) > creditNoteStillDue + 0.005 && (
                    <Alert
                        type="warning"
                        showIcon
                        message={`${formatCurrencyAmount(creditNoteStillDue, currency)} is still due on this invoice. ${formatCurrencyAmount(
                            Number(total) - creditNoteStillDue,
                            currency
                        )} of this credit note will be owed back to the customer as a refund.`}
                    />
                )}
        </Flex>
    );
};

export default SummarySection;
