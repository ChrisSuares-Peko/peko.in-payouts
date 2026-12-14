import { DeleteOutlined } from '@ant-design/icons';
import { Checkbox, Flex, Input, Typography } from 'antd';
import { useFormikContext } from 'formik';

import TextInput from '@components/atomic/inputs/TextInput';

import { CreateDocumentFormValues } from '../../types/createDocument';
import { computeLineAmounts, freightAsItem } from '../../utils/documentCalculations';

// Cells of the freight line, the last row of the items table: one unit of OTH, no discount,
// GST on top (Exclusive) at 0/5/18/40%. Taxed like any other line. Same as Invoicing.

// Fixed values on the freight row (Qty 1, Unit OTH, Discount 0, Exclusive) — shown, not editable.
export const FreightFixedCell = ({ value, label }: { value: string; label: string }) => (
    <Input value={value} disabled aria-label={label} />
);

export const FreightRcmCell = () => {
    const { values, setFieldValue } = useFormikContext<CreateDocumentFormValues>();
    return (
        <Checkbox
            id="freight.reverseCharge"
            aria-label="Reverse charge for freight"
            checked={!!values.freight?.reverseCharge}
            onChange={e => setFieldValue('freight.reverseCharge', e.target.checked)}
        />
    );
};

// Line total incl. GST (the taxable value only when the freight is RCM).
export const FreightTotalCell = () => {
    const { values } = useFormikContext<CreateDocumentFormValues>();
    const { freight } = values;
    if (!freight) return null;
    const line = computeLineAmounts(freightAsItem(freight));
    const isRcmLine = !!values.document.isReverseCharge && freight.reverseCharge;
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

export const FreightAmountCell = () => (
    <TextInput
        name="freight.amount"
        placeholder="Amount"
        type="text"
        allowTwoDecimalsOnly
        maxLength={10}
    />
);

export const FreightRemoveButton = () => {
    const { setFieldValue } = useFormikContext<CreateDocumentFormValues>();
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
