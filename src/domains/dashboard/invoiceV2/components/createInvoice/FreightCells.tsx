import { useEffect } from 'react';

import { DeleteOutlined } from '@ant-design/icons';
import { Checkbox, Flex, Input, Typography } from 'antd';
import { useFormikContext } from 'formik';

import TextInput from '@components/atomic/inputs/TextInput';

import { CreateInvoiceFormValues } from '../../types/createInvoice';
import { computeLineAmounts, freightAsItem } from '../../utils/invoiceCalculations';

// Cells of the freight line, the last row of the items table: one unit of OTH, no discount,
// GST on top (Exclusive) at 0/5/18/40%. Taxed like any other line.

// Fixed values on the freight row (Qty 1, Unit OTH, Discount 0, Exclusive) — shown, not editable.
export const FreightFixedCell = ({ value, label }: { value: string; label: string }) => (
    <Input value={value} disabled aria-label={label} />
);

export const FreightRcmCell = ({ isDisabled }: { isDisabled: boolean }) => {
    const { values, setFieldValue } = useFormikContext<CreateInvoiceFormValues>();
    return (
        <Checkbox
            id="freight.reverseCharge"
            aria-label="Reverse charge for freight"
            checked={!!values.freight?.reverseCharge}
            disabled={isDisabled}
            onChange={e => setFieldValue('freight.reverseCharge', e.target.checked)}
        />
    );
};

// Line total incl. GST (the taxable value only when the freight is RCM). On a credit note the
// amount can't go above what is still uncredited on the invoice.
export const FreightTotalCell = ({ creditNoteMaxAmount }: { creditNoteMaxAmount?: number }) => {
    const { values, setFieldValue } = useFormikContext<CreateInvoiceFormValues>();
    const { freight } = values;
    const amount = freight?.amount;
    const isCreditNoteMode = creditNoteMaxAmount != null;
    const maxAmount = creditNoteMaxAmount ?? 0;

    useEffect(() => {
        if (isCreditNoteMode && Number(amount) > maxAmount) {
            setFieldValue('freight.amount', String(maxAmount));
        }
    }, [isCreditNoteMode, maxAmount, amount, setFieldValue]);

    if (!freight) return null;
    const line = computeLineAmounts(freightAsItem(freight));
    const isRcmLine = !!values.invoice.isReverseCharge && freight.reverseCharge;
    const total = isRcmLine ? line.taxable : line.total;

    return (
        <Flex vertical gap={2}>
            <Input value={total > 0 ? total.toFixed(2) : ''} placeholder="0.00" disabled />
            {isRcmLine && (
                <Typography.Text type="secondary" className="text-xs">
                    GST {parseFloat(freight.taxRate) || 0}% · RCM
                </Typography.Text>
            )}
        </Flex>
    );
};

export const FreightAmountCell = ({ creditNoteMaxAmount }: { creditNoteMaxAmount?: number }) => (
    <Flex vertical gap={2}>
        <TextInput
            name="freight.amount"
            placeholder="Amount"
            type="text"
            allowTwoDecimalsOnly
            maxLength={10}
        />
        {creditNoteMaxAmount != null && (
            <Typography.Text type="secondary" className="text-xs">
                Max {creditNoteMaxAmount.toFixed(2)}
            </Typography.Text>
        )}
    </Flex>
);

export const FreightRemoveButton = () => {
    const { setFieldValue } = useFormikContext<CreateInvoiceFormValues>();
    return (
        <button
            type="button"
            aria-label="Remove freight"
            onClick={() => setFieldValue('freight', null)}
            className="border-0 bg-transparent p-0 flex items-center cursor-pointer text-danger"
        >
            <DeleteOutlined aria-hidden className="text-sm" />
        </button>
    );
};
