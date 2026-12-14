import { useEffect, useRef } from 'react';

import { Flex, Form, Switch, Typography } from 'antd';
import dayjs from 'dayjs';
import { getIn, useFormikContext } from 'formik';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import SelectInputWithSearch from '@components/atomic/inputs/SelectInputWithSearch';
import TextInput from '@components/atomic/inputs/TextInput';
import { DropDown } from '@customtypes/general';
import { useAppDispatch } from '@src/hooks/hooks';
import { showToast } from '@src/slices/apiSlice';

import { CURRENCY_OPTIONS, REVERSE_CHARGE_CATEGORY_OPTIONS } from '../../constants/createInvoice';
import { PAYMENT_MODE_OPTIONS } from '../../constants/settings';
import { CreateInvoiceFormValues } from '../../types/createInvoice';
import { exceedsCashLimit } from '../../utils/cashLimit';

// A cash sale is settled on the spot — in cash or by bank transfer only.
const CASH_SALE_PAYMENT_MODE_OPTIONS = PAYMENT_MODE_OPTIONS.filter(o =>
    ['CASH', 'BANK'].includes(o.value)
);

interface InvoiceDetailsFormProps {
    autoUpdateDocumentNumber?: boolean;
    isEditMode?: boolean;
    hideDateOfSupply?: boolean;
    isCreditNoteMode?: boolean;
    isQuotationMode?: boolean;
    // Settings → Default Due Days (the caller falls back to 14).
    defaultDueDays?: number;
    stateOptions?: DropDown;
}

const InvoiceDetailsForm = ({
    autoUpdateDocumentNumber = false,
    isEditMode = false,
    hideDateOfSupply = false,
    isCreditNoteMode = false,
    isQuotationMode = false,
    defaultDueDays = 14,
    stateOptions = [],
}: InvoiceDetailsFormProps) => {
    const { values, setFieldValue, errors, submitCount } =
        useFormikContext<CreateInvoiceFormValues>();
    const isInternational = values.invoice.type === 'INTERNATIONAL';
    const isCashSale = !!values.invoice.isCashSale;
    // AntD's DatePicker `minDate` bound is inclusive, so the invoice date itself (not the day
    // after it) is the earliest valid due date — same-day due dates are valid invoices.
    const minDueDate = values.invoice.invoiceDate ? dayjs(values.invoice.invoiceDate) : undefined;

    // Invoices / quotations: when the user changes the invoice date, move the due date by the
    // same amount so the payment term is kept — the default N days, or whatever term the user
    // set by hand. (It used to keep the old due date, which could even end up before the new
    // invoice date.) The first value seen — initial load / edit prefill — is left untouched.
    const prevInvoiceDateRef = useRef<string | undefined>(undefined);
    useEffect(() => {
        const prev = prevInvoiceDateRef.current;
        const next = values.invoice.invoiceDate;
        prevInvoiceDateRef.current = next;
        if (isCreditNoteMode || !prev || !next || prev === next) return;
        const { dueDate } = values.invoice;
        const termDays = dueDate ? dayjs(dueDate).diff(dayjs(prev), 'day') : defaultDueDays;
        setFieldValue(
            'invoice.dueDate',
            dayjs(next).add(Math.max(termDays, 0), 'day').format('YYYY-MM-DD')
        );
        // Only reacts to invoice-date changes; dueDate is read, not a trigger.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [values.invoice.invoiceDate, isCreditNoteMode, defaultDueDays, setFieldValue]);
    // Cash sale offers only Cash / Bank Transfer — anything else falls back to Cash.
    useEffect(() => {
        if (isCashSale && !['CASH', 'BANK'].includes(values.additional.paymentMode)) {
            setFieldValue('additional.paymentMode', 'CASH');
        }
    }, [isCashSale, values.additional.paymentMode, setFieldValue]);

    // Sec 269ST: ₹2,00,000 or more can't be received in cash for one invoice — switch the mode to
    // Bank Transfer and tell the user (the schema still blocks Cash if it is picked again).
    const dispatch = useAppDispatch();
    const showPaymentMode = !isQuotationMode && !isCreditNoteMode;
    useEffect(() => {
        if (
            showPaymentMode &&
            exceedsCashLimit(
                values.additional.paymentMode,
                values.additional.amountPaid,
                values.invoice.currency
            )
        ) {
            setFieldValue('additional.paymentMode', 'BANK');
            dispatch(
                showToast({
                    description:
                        'Cash of ₹2,00,000 or more is not allowed for one invoice (Sec 269ST). Payment Mode changed to Bank Transfer.',
                    variant: 'warning',
                })
            );
        }
    }, [
        showPaymentMode,
        values.additional.paymentMode,
        values.additional.amountPaid,
        values.invoice.currency,
        setFieldValue,
        dispatch,
    ]);

    // Reverse charge (Sec 9(3)/9(4)) is a GST rule between registered businesses: domestic INR
    // invoices only, never a cash sale. A credit note follows its invoice; quotations have none.
    const isForeignCurrency = !!values.invoice.currency && values.invoice.currency !== 'INR';
    const canReverseCharge = !isInternational && !isCashSale && !isForeignCurrency;
    const showReverseCharge = !isQuotationMode && !isCreditNoteMode && canReverseCharge;
    const isReverseCharge = !!values.invoice.isReverseCharge;
    // Rule 46(n). A credit note inherits the linked invoice's; a quotation doesn't carry one.
    const showPlaceOfSupply = !isQuotationMode && !isCreditNoteMode && !isInternational;
    useEffect(() => {
        if (!isCreditNoteMode && !canReverseCharge && values.invoice.isReverseCharge) {
            setFieldValue('invoice.isReverseCharge', false);
        }
    }, [isCreditNoteMode, canReverseCharge, values.invoice.isReverseCharge, setFieldValue]);

    // Turning reverse charge on marks every item as RCM (freight stays charged) — untick the
    // ones the supplier charges GST on. RCM lines are always GST-exclusive.
    const handleReverseChargeToggle = (checked: boolean) => {
        setFieldValue('invoice.isReverseCharge', checked);
        if (!checked) return;
        setFieldValue(
            'items',
            values.items.map(item => ({ ...item, reverseCharge: true, taxMode: 'Exclusive' }))
        );
    };
    const buyerGstin = values.buyer.gstNumber?.trim();
    // "Mark at least one line as RCM" has no input of its own — shown under the switch.
    const reverseChargeError =
        submitCount > 0
            ? (getIn(errors, 'invoice.isReverseCharge') as string | undefined)
            : undefined;

    let sectionTitle = 'Invoice Details';
    if (isCreditNoteMode) sectionTitle = 'Credit Note Details';
    else if (isQuotationMode) sectionTitle = 'Quotation Details';

    let numberPlaceholder = 'Enter Invoice Number';
    if (isQuotationMode) numberPlaceholder = 'Enter Quotation Number';
    else if (isCreditNoteMode) numberPlaceholder = 'Enter CN Number';

    let numberLabel = 'Invoice Number';
    if (isCreditNoteMode) numberLabel = 'Credit Note Number';
    else if (isQuotationMode) numberLabel = 'Quotation Number';

    return (
        <Form layout="vertical" className="w-full [&_.ant-form-item]:mb-0">
            <Flex vertical gap={14} className="w-full">
                <Typography.Text className="text-xl font-medium">{sectionTitle}</Typography.Text>

                <Flex vertical gap={4}>
                    <span className="ant-form-item-label" style={{ paddingBottom: 0 }}>
                        {numberLabel}
                    </span>
                    <Flex gap={8} align="flex-start" className="flex-row">
                        <TextInput
                            name="invoice.invoicePrefix"
                            placeholder="Prefix"
                            type="text"
                            formItemClass="m-0 w-24"
                            isDisabled={isEditMode}
                        />
                        <TextInput
                            name="invoice.invoiceNumber"
                            placeholder={numberPlaceholder}
                            type="text"
                            formItemClass="m-0 flex-1"
                            isDisabled={isEditMode || autoUpdateDocumentNumber}
                        />
                    </Flex>
                </Flex>

                {isInternational && (
                    <Flex className="w-full [&_.ant-form-item]:mb-0 [&_.ant-form-item]:w-full">
                        <SelectInputWithSearch
                            name="invoice.currency"
                            label="Currency"
                            placeholder="Select Currency"
                            options={CURRENCY_OPTIONS}
                            isRequired
                        />
                    </Flex>
                )}

                <DatePickerInput
                    name="invoice.invoiceDate"
                    label={isCreditNoteMode || isQuotationMode ? 'Issue Date' : 'Invoice Date'}
                    placeholder="Select date"
                    classes="w-full"
                    formItemClass="m-0"
                    needConfirm={false}
                    maxDate={dayjs()}
                    isRequired
                />

                {/* A credit note isn't a payment demand — no due date (Rule 53(1A)). */}
                {!isCreditNoteMode && (
                    <DatePickerInput
                        name="invoice.dueDate"
                        label={isQuotationMode ? 'Valid Until' : 'Due Date'}
                        placeholder="Select date"
                        classes="w-full"
                        formItemClass="m-0"
                        needConfirm={false}
                        minDate={minDueDate}
                        isRequired
                    />
                )}

                {!hideDateOfSupply && (
                    <DatePickerInput
                        name="invoice.dateOfSupply"
                        label="Date of Supply"
                        placeholder="Select date"
                        classes="w-full"
                        formItemClass="m-0"
                        needConfirm={false}
                    />
                )}

                {showPlaceOfSupply && (
                    <Flex className="w-full [&_.ant-form-item]:mb-0 [&_.ant-form-item]:w-full">
                        <SelectInputWithSearch
                            name="invoice.placeOfSupply"
                            label="Place of Supply"
                            placeholder="Select State"
                            options={stateOptions}
                            isRequired={!isCashSale}
                        />
                    </Flex>
                )}

                {showPaymentMode && (
                    <SelectInput
                        name="additional.paymentMode"
                        label="Payment Mode"
                        placeholder="Select payment mode"
                        options={isCashSale ? CASH_SALE_PAYMENT_MODE_OPTIONS : PAYMENT_MODE_OPTIONS}
                        isRequired
                    />
                )}

                {showReverseCharge && (
                    <Flex vertical gap={8}>
                        <Flex align="center" gap={8}>
                            <Switch
                                id="invoice.isReverseCharge"
                                size="small"
                                checked={isReverseCharge}
                                onChange={handleReverseChargeToggle}
                            />
                            <Typography.Text>Reverse charge (RCM)</Typography.Text>
                        </Flex>
                        {reverseChargeError && (
                            <Typography.Text type="danger" className="text-xs">
                                {reverseChargeError}
                            </Typography.Text>
                        )}
                        {isReverseCharge && (
                            <>
                                <SelectInput
                                    name="invoice.reverseChargeCategory"
                                    label="Reverse charge category"
                                    placeholder="Select category"
                                    options={REVERSE_CHARGE_CATEGORY_OPTIONS}
                                    isRequired
                                />
                                <Typography.Text type="secondary" className="text-xs">
                                    {buyerGstin
                                        ? `Recipient GSTIN ${buyerGstin} pays the GST on lines marked RCM. It is shown on the invoice but not added to the total.`
                                        : "Add the customer's GSTIN — under reverse charge the recipient pays the GST."}
                                </Typography.Text>
                            </>
                        )}
                    </Flex>
                )}
            </Flex>
        </Form>
    );
};

export default InvoiceDetailsForm;
